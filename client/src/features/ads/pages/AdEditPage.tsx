import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { AppShell } from '@/components/AppShell';
import { StatusState } from '@/components/StatusState';
import { CATEGORY_FIELDS, CATEGORY_OPTIONS } from '@/features/ads/constants';
import { AiChatPanel } from '@/features/ads/components/AiChatPanel';
import { DescriptionDiff } from '@/features/ads/components/DescriptionDiff';
import {
  askAboutAd,
  suggestDescription,
  suggestPrice,
} from '@/features/ads/services/ollama';
import { getItem, updateItem } from '@/features/ads/services/api';
import {
  buildAiSnapshot,
  createEmptyParams,
  getDraftStorageKey,
  toFormValues,
  toUpdatePayload,
} from '@/features/ads/utils';
import { isAbortError } from '@/lib/network';
import type { AiChatMessage, ItemCategory, ItemFormValues } from '@/types/ads';

function safeParseDraft(value: string | null) {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as ItemFormValues;
  } catch {
    return null;
  }
}

function getValidationMessage(formValues: ItemFormValues | null) {
  if (!formValues) {
    return null;
  }

  if (!formValues.title.trim()) {
    return 'Название обязательно для сохранения.';
  }

  if (!formValues.price.trim()) {
    return 'Цена обязательна для сохранения.';
  }

  const price = Number(formValues.price);

  if (!Number.isFinite(price) || price < 0) {
    return 'Цена должна быть числом не меньше 0.';
  }

  return null;
}

function createController(ref: MutableRefObject<AbortController | null>) {
  ref.current?.abort();
  const controller = new AbortController();
  ref.current = controller;
  return controller;
}

function createChatMessage(
  role: AiChatMessage['role'],
  content: string,
): AiChatMessage {
  return {
    id: crypto.randomUUID(),
    role,
    content,
  };
}

export function AdEditPage() {
  const { id } = useParams();
  const itemId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const saveControllerRef = useRef<AbortController | null>(null);
  const descriptionControllerRef = useRef<AbortController | null>(null);
  const priceControllerRef = useRef<AbortController | null>(null);
  const chatControllerRef = useRef<AbortController | null>(null);

  const [formValues, setFormValues] = useState<ItemFormValues | null>(null);
  const [draftValue, setDraftValue] = useState<ItemFormValues | null>(null);
  const [persistDraft, setPersistDraft] = useState(false);
  const [descriptionSuggestion, setDescriptionSuggestion] = useState('');
  const [descriptionBaseline, setDescriptionBaseline] = useState('');
  const [priceSuggestion, setPriceSuggestion] = useState<{
    value: number;
    rationale: string;
  } | null>(null);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<AiChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatErrorMessage, setChatErrorMessage] = useState<string | null>(null);

  const itemQuery = useQuery({
    queryKey: ['ad', itemId],
    queryFn: ({ signal }) => getItem(itemId, signal),
    enabled: Number.isFinite(itemId),
  });

  const draftStorageKey = useMemo(
    () => (Number.isFinite(itemId) ? getDraftStorageKey(itemId) : ''),
    [itemId],
  );

  function abortActiveRequests() {
    saveControllerRef.current?.abort();
    descriptionControllerRef.current?.abort();
    priceControllerRef.current?.abort();
    chatControllerRef.current?.abort();
  }

  useEffect(() => {
    return () => {
      void queryClient.cancelQueries({ queryKey: ['ad', itemId] });
      abortActiveRequests();
    };
  }, [itemId, queryClient]);

  useEffect(() => {
    if (!itemQuery.data || formValues) {
      return;
    }

    const baseValues = toFormValues(itemQuery.data);
    const storedDraft = safeParseDraft(localStorage.getItem(draftStorageKey));

    setFormValues(baseValues);

    if (
      storedDraft &&
      JSON.stringify(storedDraft) !== JSON.stringify(baseValues)
    ) {
      setDraftValue(storedDraft);
      return;
    }

    setPersistDraft(true);
  }, [draftStorageKey, formValues, itemQuery.data]);

  useEffect(() => {
    if (!persistDraft || !formValues || !draftStorageKey) {
      return;
    }

    localStorage.setItem(draftStorageKey, JSON.stringify(formValues));
  }, [draftStorageKey, formValues, persistDraft]);

  const saveMutation = useMutation({
    mutationFn: ({
      payload,
      signal,
    }: {
      payload: ReturnType<typeof toUpdatePayload>;
      signal: AbortSignal;
    }) => updateItem(itemId, payload, signal),
    onSuccess: async () => {
      if (draftStorageKey) {
        localStorage.removeItem(draftStorageKey);
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['catalog'] }),
        queryClient.invalidateQueries({ queryKey: ['ad', itemId] }),
      ]);

      void navigate(`/ads/${itemId}`);
    },
  });

  const descriptionMutation = useMutation({
    mutationFn: ({
      snapshot,
      signal,
    }: {
      snapshot: string;
      signal: AbortSignal;
    }) => suggestDescription(snapshot, signal),
    onSuccess: suggestion => {
      setDescriptionSuggestion(suggestion);
    },
  });

  const priceMutation = useMutation({
    mutationFn: ({
      snapshot,
      signal,
    }: {
      snapshot: string;
      signal: AbortSignal;
    }) => suggestPrice(snapshot, signal),
    onSuccess: suggestion => {
      setPriceSuggestion(suggestion);
    },
  });

  const chatMutation = useMutation({
    mutationFn: ({
      snapshot,
      history,
      message,
      signal,
    }: {
      snapshot: string;
      history: AiChatMessage[];
      message: string;
      signal: AbortSignal;
    }) => askAboutAd(snapshot, history, message, signal),
  });

  function updateForm(nextValues: Partial<ItemFormValues>) {
    setDraftValue(null);
    setPersistDraft(true);
    setSubmitMessage(null);
    setFormValues(current => (current ? { ...current, ...nextValues } : current));
  }

  function updateParamValue(key: string, value: string) {
    setDraftValue(null);
    setPersistDraft(true);
    setSubmitMessage(null);
    setFormValues(current =>
      current
        ? {
            ...current,
            params: {
              ...current.params,
              [key]: value,
            },
          }
        : current,
    );
  }

  function changeCategory(category: ItemCategory) {
    updateForm({
      category,
      params: createEmptyParams(category),
    });
  }

  async function handleSave() {
    if (!formValues) {
      return;
    }

    const validationMessage = getValidationMessage(formValues);

    if (validationMessage) {
      setSubmitMessage(validationMessage);
      return;
    }

    setSubmitMessage(null);
    const controller = createController(saveControllerRef);

    try {
      await saveMutation.mutateAsync({
        payload: toUpdatePayload(formValues),
        signal: controller.signal,
      });
    } catch (error) {
      if (isAbortError(error)) {
        return;
      }
    }
  }

  async function handleDescriptionRequest() {
    if (!formValues) {
      return;
    }

    descriptionMutation.reset();
    setDescriptionBaseline(formValues.description);
    const controller = createController(descriptionControllerRef);

    try {
      await descriptionMutation.mutateAsync({
        snapshot: buildAiSnapshot(formValues),
        signal: controller.signal,
      });
    } catch (error) {
      if (isAbortError(error)) {
        return;
      }
    }
  }

  async function handlePriceRequest() {
    if (!formValues) {
      return;
    }

    priceMutation.reset();
    const controller = createController(priceControllerRef);

    try {
      await priceMutation.mutateAsync({
        snapshot: buildAiSnapshot(formValues),
        signal: controller.signal,
      });
    } catch (error) {
      if (isAbortError(error)) {
        return;
      }
    }
  }

  async function handleChatSubmit() {
    if (!formValues || !chatInput.trim()) {
      return;
    }

    chatMutation.reset();
    setChatErrorMessage(null);

    const nextUserMessage = createChatMessage('user', chatInput.trim());
    const nextHistory = [...chatMessages, nextUserMessage];
    const controller = createController(chatControllerRef);

    setChatMessages(nextHistory);
    setChatInput('');

    try {
      const answer = await chatMutation.mutateAsync({
        snapshot: buildAiSnapshot(formValues),
        history: nextHistory,
        message: nextUserMessage.content,
        signal: controller.signal,
      });

      setChatMessages(currentMessages => [
        ...currentMessages,
        createChatMessage('assistant', answer),
      ]);
    } catch (error) {
      if (isAbortError(error)) {
        return;
      }

      setChatErrorMessage(
        error instanceof Error
          ? error.message
          : 'Не удалось получить ответ от ИИ.',
      );
    }
  }

  const actions = (
    <div className="button-row">
      <Link className="button button--ghost" to={`/ads/${itemId}`}>
        Отменить
      </Link>
      <button
        className="button"
        disabled={saveMutation.isPending}
        onClick={() => {
          void handleSave();
        }}
        type="button"
      >
        {saveMutation.isPending ? 'Сохраняю...' : 'Сохранить'}
      </button>
    </div>
  );

  return (
    <AppShell
      actions={actions}
      subtitle={`Редактирование объявления #${itemId}`}
      title="Редактирование объявления"
    >
      {!Number.isFinite(itemId) ? (
        <StatusState
          description="Проверь адрес страницы и попробуй открыть форму заново."
          title="Некорректный идентификатор"
        />
      ) : null}

      {Number.isFinite(itemId) && itemQuery.isLoading ? (
        <StatusState
          description="Подгружаю данные объявления для редактирования."
          title="Загружаю форму"
        />
      ) : null}

      {Number.isFinite(itemId) && itemQuery.isError ? (
        <StatusState
          action={
            <button
              className="button"
              onClick={() => {
                void itemQuery.refetch();
              }}
              type="button"
            >
              Повторить
            </button>
          }
          description={
            itemQuery.error instanceof Error
              ? itemQuery.error.message
              : 'Не удалось загрузить форму редактирования.'
          }
          title="Ошибка загрузки"
        />
      ) : null}

      {formValues ? (
        <div className="edit-layout">
          {draftValue ? (
            <section className="draft-banner">
              <div>
                <h2>Найден черновик</h2>
                <p>
                  В черновике браузера есть несохранённые изменения. Можно восстановить
                  их или продолжить с серверной версии.
                </p>
              </div>

              <div className="button-row">
                <button
                  className="button"
                  onClick={() => {
                    setFormValues(draftValue);
                    setDraftValue(null);
                    setPersistDraft(true);
                  }}
                  type="button"
                >
                  Восстановить
                </button>
                <button
                  className="button button--ghost"
                  onClick={() => {
                    setDraftValue(null);
                    setPersistDraft(true);
                  }}
                  type="button"
                >
                  Игнорировать
                </button>
              </div>
            </section>
          ) : null}

          <div className="edit-grid">
            <section className="form-card">
              <div className="form-grid">
                <label className="form-field">
                  <span>Категория</span>
                  <select
                    onChange={event =>
                      changeCategory(event.target.value as ItemCategory)
                    }
                    value={formValues.category}
                  >
                    {CATEGORY_OPTIONS.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="form-field">
                  <span>Название</span>
                  <input
                    onChange={event =>
                      updateForm({ title: event.target.value })
                    }
                    placeholder="Название объявления"
                    type="text"
                    value={formValues.title}
                  />
                </label>

                <div className="inline-action-field">
                  <label className="form-field">
                    <span>Цена</span>
                    <input
                      min="0"
                      onChange={event =>
                        updateForm({ price: event.target.value })
                      }
                      placeholder="Например, 120000"
                      type="number"
                      value={formValues.price}
                    />
                  </label>

                  <button
                    className="button button--ghost"
                    disabled={priceMutation.isPending}
                    onClick={() => {
                      void handlePriceRequest();
                    }}
                    type="button"
                  >
                    {priceMutation.isPending
                      ? 'Запрашиваю цену...'
                      : 'Узнать рыночную цену'}
                  </button>
                </div>
              </div>

              <section className="form-section">
                <h2>Характеристики</h2>
                <div className="form-grid">
                  {CATEGORY_FIELDS[formValues.category].map(field => (
                    <label className="form-field" key={field.key}>
                      <span>{field.label}</span>
                      {field.input === 'select' ? (
                        <select
                          onChange={event =>
                            updateParamValue(field.key, event.target.value)
                          }
                          value={formValues.params[field.key] ?? ''}
                        >
                          <option value="">Не выбрано</option>
                          {field.options?.map(option => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          onChange={event =>
                            updateParamValue(field.key, event.target.value)
                          }
                          placeholder={field.placeholder}
                          type={field.input}
                          value={formValues.params[field.key] ?? ''}
                        />
                      )}
                    </label>
                  ))}
                </div>
              </section>

              <section className="form-section">
                <div className="section-heading">
                  <h2>Описание</h2>
                  <button
                    className="button button--ghost"
                    disabled={descriptionMutation.isPending}
                    onClick={() => {
                      void handleDescriptionRequest();
                    }}
                    type="button"
                  >
                    {descriptionMutation.isPending
                      ? 'Генерирую...'
                      : formValues.description.trim()
                        ? 'Улучшить описание'
                        : 'Придумать описание'}
                  </button>
                </div>

                <label className="form-field">
                  <textarea
                    maxLength={1000}
                    onChange={event =>
                      updateForm({ description: event.target.value })
                    }
                    placeholder="Добавь описание объявления"
                    rows={8}
                    value={formValues.description}
                  />
                  <span className="field-counter">
                    {formValues.description.length} / 1000
                  </span>
                </label>
              </section>

              {submitMessage ? (
                <p className="form-message form-message--error">
                  {submitMessage}
                </p>
              ) : null}

              {saveMutation.isError && !isAbortError(saveMutation.error) ? (
                <p className="form-message form-message--error">
                  {saveMutation.error instanceof Error
                    ? saveMutation.error.message
                    : 'Не удалось сохранить изменения.'}
                </p>
              ) : null}
            </section>

            <aside className="assistant-panel">
              <section className="assistant-card">
                <h2>Подсказки ИИ</h2>
                <p>
                  Ollama получает текущий контекст объявления и помогает с
                  описанием, ценой и уточняющими вопросами.
                </p>
              </section>

              {descriptionSuggestion ? (
                <section className="assistant-card">
                  <div className="section-heading">
                    <h3>Предложение по описанию</h3>
                    <button
                      className="button"
                      onClick={() =>
                        updateForm({ description: descriptionSuggestion })
                      }
                      type="button"
                    >
                      Применить
                    </button>
                  </div>

                  <p className="assistant-card__content">
                    {descriptionSuggestion}
                  </p>
                </section>
              ) : null}

              {descriptionSuggestion ? (
                <DescriptionDiff
                  after={descriptionSuggestion}
                  before={descriptionBaseline}
                />
              ) : null}

              {priceSuggestion ? (
                <section className="assistant-card">
                  <div className="section-heading">
                    <h3>Предложение по цене</h3>
                    <button
                      className="button"
                      onClick={() =>
                        updateForm({ price: String(priceSuggestion.value) })
                      }
                      type="button"
                    >
                      Применить
                    </button>
                  </div>

                  <p className="assistant-card__price">
                    {priceSuggestion.value.toLocaleString('ru-RU')} ₽
                  </p>
                  <p className="assistant-card__content">
                    {priceSuggestion.rationale}
                  </p>
                </section>
              ) : null}

              <AiChatPanel
                errorMessage={chatErrorMessage}
                inputValue={chatInput}
                isPending={chatMutation.isPending}
                messages={chatMessages}
                onInputChange={setChatInput}
                onSubmit={() => {
                  void handleChatSubmit();
                }}
              />

              {descriptionMutation.isError &&
              !isAbortError(descriptionMutation.error) ? (
                <section className="assistant-card assistant-card--error">
                  <h3>Не удалось получить описание</h3>
                  <p>
                    {descriptionMutation.error instanceof Error
                      ? descriptionMutation.error.message
                      : 'Попробуй ещё раз после запуска Ollama.'}
                  </p>
                </section>
              ) : null}

              {priceMutation.isError && !isAbortError(priceMutation.error) ? (
                <section className="assistant-card assistant-card--error">
                  <h3>Не удалось получить цену</h3>
                  <p>
                    {priceMutation.error instanceof Error
                      ? priceMutation.error.message
                      : 'Попробуй ещё раз после запуска Ollama.'}
                  </p>
                </section>
              ) : null}
            </aside>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
