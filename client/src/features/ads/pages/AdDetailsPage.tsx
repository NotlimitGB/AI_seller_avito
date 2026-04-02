import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';

import { AppShell } from '@/components/AppShell';
import { PlaceholderImage } from '@/components/PlaceholderImage';
import { StatusState } from '@/components/StatusState';
import { RevisionAlert } from '@/features/ads/components/RevisionAlert';
import { getItem } from '@/features/ads/services/api';
import {
  formatDate,
  formatPrice,
  getVisibleCharacteristics,
  getMissingFieldLabels,
} from '@/features/ads/utils';

export function AdDetailsPage() {
  const { id } = useParams();
  const itemId = Number(id);
  const queryClient = useQueryClient();

  const itemQuery = useQuery({
    queryKey: ['ad', itemId],
    queryFn: ({ signal }) => getItem(itemId, signal),
    enabled: Number.isFinite(itemId),
  });

  useEffect(() => {
    return () => {
      void queryClient.cancelQueries({ queryKey: ['ad', itemId] });
    };
  }, [itemId, queryClient]);

  const actions = (
    <div className="button-row">
      <Link className="button button--ghost" to="/ads">
        К списку
      </Link>
      <Link className="button" to={`/ads/${itemId}/edit`}>
        Редактировать
      </Link>
    </div>
  );

  return (
    <AppShell actions={actions} subtitle={`Объявление #${itemId}`} title="Просмотр объявления">
      {!Number.isFinite(itemId) ? (
        <StatusState
          description="Проверь адрес страницы и попробуй открыть объявление заново."
          title="Некорректный идентификатор"
        />
      ) : null}

      {Number.isFinite(itemId) && itemQuery.isLoading ? (
        <StatusState
          description="Подтягиваю полную карточку объявления."
          title="Загружаю объявление"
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
              : 'Не удалось загрузить объявление.'
          }
          title="Ошибка загрузки"
        />
      ) : null}

      {itemQuery.data ? (
        <div className="details-layout">
          <section className="details-hero">
            <div>
              <h2 className="details-hero__title">{itemQuery.data.title}</h2>
              <p className="details-hero__price">{formatPrice(itemQuery.data.price)}</p>
            </div>

            <dl className="details-meta">
              <div>
                <dt>Опубликовано</dt>
                <dd>{formatDate(itemQuery.data.createdAt)}</dd>
              </div>
              <div>
                <dt>Обновлено</dt>
                <dd>{formatDate(itemQuery.data.updatedAt)}</dd>
              </div>
            </dl>
          </section>

          <section className="details-content">
            <div className="details-gallery">
              <PlaceholderImage />
            </div>

            <div className="details-content__main">
              {itemQuery.data.needsRevision ? (
                <RevisionAlert fields={getMissingFieldLabels(itemQuery.data)} />
              ) : null}

              <section className="details-section">
                <h3>Характеристики</h3>
                {getVisibleCharacteristics(itemQuery.data).length > 0 ? (
                  <dl className="details-specs">
                    {getVisibleCharacteristics(itemQuery.data).map(entry => (
                      <div className="details-specs__row" key={entry.key}>
                        <dt>{entry.label}</dt>
                        <dd>{entry.value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="details-empty">
                    Характеристики пока не заполнены.
                  </p>
                )}
              </section>

              <section className="details-section">
                <h3>Описание</h3>
                <p className="details-description">
                  {itemQuery.data.description?.trim()
                    ? itemQuery.data.description
                    : 'Описание ещё не добавлено.'}
                </p>
              </section>
            </div>
          </section>
        </div>
      ) : null}
    </AppShell>
  );
}
