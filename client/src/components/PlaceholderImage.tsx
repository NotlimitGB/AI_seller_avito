type PlaceholderImageProps = {
  compact?: boolean;
};

export function PlaceholderImage({ compact = false }: PlaceholderImageProps) {
  return (
    <div
      aria-hidden="true"
      className={compact ? 'placeholder placeholder--compact' : 'placeholder'}
    >
      <div className="placeholder__icon">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

