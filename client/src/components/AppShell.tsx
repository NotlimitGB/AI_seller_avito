import type { PropsWithChildren, ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { useTheme } from '@/app/useTheme';

type AppShellProps = PropsWithChildren<{
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}>;

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: AppShellProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="app-shell">
      <div className="app-shell__gradient" />
      <div className="app-shell__container">
        <header className="app-header">
          <Link className="app-header__brand" to="/ads">
            кабинет продавца
          </Link>

          <button className="theme-toggle" onClick={toggleTheme} type="button">
            {theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
          </button>
        </header>

        <main className="page-card">
          <section className="page-card__header">
            <div>
              <h1 className="page-title">{title}</h1>
              {subtitle ? <p className="page-subtitle">{subtitle}</p> : null}
            </div>
            {actions ? <div className="page-actions">{actions}</div> : null}
          </section>

          {children}
        </main>
      </div>
    </div>
  );
}
