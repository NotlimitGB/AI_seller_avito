type RevisionAlertProps = {
  fields: string[];
};

export function RevisionAlert({ fields }: RevisionAlertProps) {
  if (fields.length === 0) {
    return null;
  }

  return (
    <section className="revision-alert">
      <div className="revision-alert__badge">Требуются доработки</div>
      <p className="revision-alert__text">
        У объявления не заполнены поля:
      </p>
      <ul className="revision-alert__list">
        {fields.map(field => (
          <li key={field}>{field}</li>
        ))}
      </ul>
    </section>
  );
}

