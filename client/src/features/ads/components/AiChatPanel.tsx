import type { AiChatMessage } from '@/types/ads';

type AiChatPanelProps = {
  inputValue: string;
  isPending: boolean;
  messages: AiChatMessage[];
  errorMessage: string | null;
  onInputChange: (value: string) => void;
  onSubmit: () => void;
};

export function AiChatPanel({
  inputValue,
  isPending,
  messages,
  errorMessage,
  onInputChange,
  onSubmit,
}: AiChatPanelProps) {
  return (
    <section className="assistant-card">
      <div className="section-heading">
        <h3>Чат с ИИ</h3>
        {isPending ? <span className="assistant-card__hint">Ассистент печатает...</span> : null}
      </div>

      <div className="chat-thread">
        {messages.length > 0 ? (
          messages.map(message => (
            <article
              className={
                message.role === 'assistant'
                  ? 'chat-message chat-message--assistant'
                  : 'chat-message chat-message--user'
              }
              key={message.id}
            >
              <h4>{message.role === 'assistant' ? 'Ассистент' : 'Вы'}</h4>
              <p>{message.content}</p>
            </article>
          ))
        ) : (
          <p className="chat-thread__empty">
            Спроси у ИИ, как улучшить объявление или на что обратить внимание.
          </p>
        )}
      </div>

      <label className="form-field">
        <span>Сообщение</span>
        <textarea
          maxLength={400}
          onChange={event => onInputChange(event.target.value)}
          placeholder="Например: что ещё стоит добавить в описание?"
          rows={4}
          value={inputValue}
        />
      </label>

      <div className="assistant-card__footer">
        <span className="field-counter">{inputValue.length} / 400</span>
        <button
          className="button"
          disabled={isPending || !inputValue.trim()}
          onClick={onSubmit}
          type="button"
        >
          Отправить
        </button>
      </div>

      {errorMessage ? (
        <p className="form-message form-message--error">{errorMessage}</p>
      ) : null}
    </section>
  );
}
