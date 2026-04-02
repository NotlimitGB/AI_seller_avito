import type { AiChatMessage, PriceSuggestion } from '@/types/ads';

const OLLAMA_BASE_URL = import.meta.env.VITE_OLLAMA_BASE_URL ?? '/ollama';
const OLLAMA_MODEL = import.meta.env.VITE_OLLAMA_MODEL ?? 'llama3';

type OllamaGenerateResponse = {
  response: string;
};

async function requestOllama(prompt: string, signal?: AbortSignal) {
  const response = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      stream: false,
      prompt,
    }),
  });

  const data = (await response.json().catch(() => undefined)) as
    | OllamaGenerateResponse
    | undefined;

  if (!response.ok || !data?.response) {
    throw new Error(
      'Не удалось получить ответ от Ollama. Проверьте, что сервис запущен через `ollama serve`.',
    );
  }

  return data.response.trim();
}

function extractJsonValue<T>(rawText: string): T {
  const candidate = rawText.match(/\{[\s\S]*\}/)?.[0] ?? rawText;
  return JSON.parse(candidate) as T;
}

export async function suggestDescription(
  itemSnapshot: string,
  signal?: AbortSignal,
) {
  return requestOllama(
    [
      'Ты ИИ-помощник продавца на Авито.',
      'Составь улучшенное описание объявления на русском языке.',
      'Описание должно быть честным, конкретным, без кликбейта и не длиннее 1000 символов.',
      'Учитывай только информацию из входных данных.',
      'Верни только текст описания без кавычек и без пояснений.',
      '',
      itemSnapshot,
    ].join('\n'),
    signal,
  );
}

export async function suggestPrice(
  itemSnapshot: string,
  signal?: AbortSignal,
): Promise<PriceSuggestion> {
  const rawResponse = await requestOllama(
    [
      'Ты ИИ-помощник продавца на Авито.',
      'Оцени разумную рыночную цену в рублях и кратко объясни логику.',
      'Верни только JSON без markdown в формате {"value":123456,"rationale":"..."}',
      '',
      itemSnapshot,
    ].join('\n'),
    signal,
  );

  return extractJsonValue<PriceSuggestion>(rawResponse);
}

export async function askAboutAd(
  itemSnapshot: string,
  history: AiChatMessage[],
  message: string,
  signal?: AbortSignal,
) {
  return requestOllama(
    [
      'Ты ИИ-помощник продавца на Авито.',
      'Отвечай на русском языке, кратко и по делу.',
      'Используй только контекст текущего объявления.',
      'Если данных недостаточно, честно скажи об этом.',
      '',
      'Контекст объявления:',
      itemSnapshot,
      '',
      'История диалога:',
      history.length > 0
        ? history
            .map(
              entry =>
                `${entry.role === 'user' ? 'Пользователь' : 'Ассистент'}: ${entry.content}`,
            )
            .join('\n')
        : 'История пуста.',
      '',
      `Новый вопрос пользователя: ${message}`,
      'Верни только текст ответа без markdown и без служебных пояснений.',
    ].join('\n'),
    signal,
  );
}
