import type { AdItem, ItemUpdateInput } from '@/types/ads';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

type ApiErrorPayload = {
  error?: unknown;
};

export class ApiError extends Error {
  status: number;

  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const data = (await response.json().catch(() => undefined)) as
    | T
    | ApiErrorPayload
    | undefined;

  if (!response.ok) {
    const details =
      data &&
      typeof data === 'object' &&
      'error' in data
        ? data.error
        : undefined;

    const fallbackMessage =
      response.status === 400
        ? 'Запрос не прошёл проверку. Проверьте заполненные поля.'
        : response.status === 404
          ? 'Запрошенные данные не найдены.'
          : response.status >= 500
            ? 'Сервис временно недоступен. Попробуйте ещё раз позже.'
            : 'Не удалось выполнить запрос.';

    throw new ApiError(
      typeof details === 'string' ? details : fallbackMessage,
      response.status,
      details,
    );
  }

  return data as T;
}

export async function getItem(id: number, signal?: AbortSignal) {
  return requestJson<AdItem>(`/items/${id}`, { signal });
}

export async function getCatalog(signal?: AbortSignal) {
  const meta = await requestJson<{ total: number }>(`/items?limit=1&skip=0`, {
    signal,
  });
  const ids = Array.from({ length: meta.total }, (_, index) => index + 1);

  const results = await Promise.allSettled(
    ids.map(id => getItem(id, signal)),
  );

  if (signal?.aborted) {
    throw new DOMException('Запрос был отменён', 'AbortError');
  }

  return results
    .filter(
      (result): result is PromiseFulfilledResult<AdItem> =>
        result.status === 'fulfilled',
    )
    .map(result => result.value)
    .sort((left, right) => left.id - right.id);
}

export async function updateItem(
  id: number,
  payload: ItemUpdateInput,
  signal?: AbortSignal,
) {
  return requestJson<{ success: boolean }>(`/items/${id}`, {
    method: 'PUT',
    signal,
    body: JSON.stringify(payload),
  });
}
