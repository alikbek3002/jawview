import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Logo } from '@/components/ui/Logo';
import { Disclaimer } from '@/components/ui/Disclaimer';

const NAV = [
  { to: '/dashboard', key: 'dashboard', desktopOnly: false },
  { to: '/xray', key: 'xray', desktopOnly: false },
  { to: '/cases', key: 'cases', desktopOnly: false },
  { to: '/workspace', key: 'workspace', desktopOnly: true },
  { to: '/settings', key: 'settings', desktopOnly: false },
] as const;

/** Header for app pages (Home, Cases, Settings). The language lives in Settings, not here. */
export function AppHeader() {
  const { t } = useTranslation();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg">
      <div className="mx-auto flex h-12 max-w-5xl items-center gap-6 px-6 max-sm:gap-3 max-sm:px-4">
        <Logo to="/dashboard" wordmarkOnPhone={false} />
        <nav aria-label={t('pages.nav.label')} className="jv-scroll flex min-w-0 flex-1 items-center gap-1 overflow-x-auto max-sm:gap-0">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              data-testid={`nav-${n.key}`}
              className={({ isActive }) =>
                `relative flex h-12 items-center px-2 text-[13px] max-sm:px-1.5 whitespace-nowrap transition-colors ${n.desktopOnly ? 'max-sm:hidden ' : ''}${
                  isActive ? 'text-fg after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:bg-accent' : 'text-fg-2 hover:text-fg'
                }`
              }
            >
              {t(`common.nav.${n.key}`)}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}

/** Page frame for simple app pages: title + optional lead, content, one quiet disclaimer line. */
export function AppPage({ title, lead, actions, children }: { title?: ReactNode; lead?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-col bg-bg">
      <AppHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 pt-10 pb-12 max-sm:px-4 max-sm:pt-6">
        {title && (
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-[22px] leading-tight font-semibold text-fg">{title}</h1>
              {lead && <p className="mt-1.5 max-w-2xl text-[14px] text-fg-2">{lead}</p>}
            </div>
            {actions}
          </div>
        )}
        {children}
      </main>
      <footer className="mx-auto w-full max-w-5xl px-6 max-sm:px-4">
        <div className="border-t border-line py-4">
          <Disclaimer />
        </div>
      </footer>
    </div>
  );
}

export default AppHeader;
