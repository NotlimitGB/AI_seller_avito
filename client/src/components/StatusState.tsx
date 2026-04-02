import type { ReactNode } from 'react';

type StatusStateProps = {
  title: string;
  description: string;
  action?: ReactNode;
};

export function StatusState({
  title,
  description,
  action,
}: StatusStateProps) {
  return (
    <div className="status-state">
      <h2 className="status-state__title">{title}</h2>
      <p className="status-state__description">{description}</p>
      {action ? <div>{action}</div> : null}
    </div>
  );
}
