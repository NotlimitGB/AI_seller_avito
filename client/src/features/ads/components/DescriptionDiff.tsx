import { buildDescriptionDiff } from '@/features/ads/diff';

type DescriptionDiffProps = {
  before: string;
  after: string;
};

function DiffColumn({
  title,
  segments,
}: {
  title: string;
  segments: ReturnType<typeof buildDescriptionDiff>[keyof ReturnType<
    typeof buildDescriptionDiff
  >];
}) {
  return (
    <section className="diff-card">
      <h4>{title}</h4>
      <p className="diff-card__content">
        {segments.map((segment, index) => (
          <span
            className={`diff-token diff-token--${segment.kind}`}
            key={`${segment.kind}-${index}-${segment.value}`}
          >
            {segment.value}
          </span>
        ))}
      </p>
    </section>
  );
}

export function DescriptionDiff({ before, after }: DescriptionDiffProps) {
  const diff = buildDescriptionDiff(before, after);

  return (
    <section className="assistant-card">
      <h3>Было → Стало</h3>
      <div className="diff-grid">
        <DiffColumn segments={diff.before} title="Было" />
        <DiffColumn segments={diff.after} title="Стало" />
      </div>
    </section>
  );
}

