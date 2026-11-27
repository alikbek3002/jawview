import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { Disclaimer } from '@/components/ui/Disclaimer';

const NAV = [
  { to: '/dashboard', key: 'dashboard' },
  { to: '/workspace', key: 'workspace' },
  { to: '/cases', key: 'cases' },
  { to: '/patient', key: 'patient' },
  { to: '/settings', key: 'settings' },
] as const;

/** Header for app pages (Dashboard, Cases, Settings). */
export function AppHeader() {
  const { t } = useTranslation();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <Logo />
        <nav aria-label={t('pages.nav.label')} className="jv-scroll -mx-1 flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              data-testid={`nav-${n.key}`}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] transition-colors ${
                  isActive ? 'bg-panel text-fg' : 'text-fg-2 hover:text-fg'
                }`
              }
            >
              {t(`common.nav.${n.key}`)}
            </NavLink>
          ))}
        </nav>
        <span className="hidden items-center gap-1.5 text-[12px] text-fg-2 lg:flex" title={t('common.localOnlyHint')}>
          <ShieldCheck size={14} className="text-accent" aria-hidden />
          {t('common.localOnly')}
        </span>
        <LanguageSwitcher />
      </div>
    </header>
  );
}

/** Page frame for simple app pages. */
export function AppPage({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-col bg-bg">
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <footer className="mx-auto w-full max-w-6xl border-t border-line px-4 py-3"><Disclaimer /></footer>
    </div>
  );
}

export default AppHeader;
