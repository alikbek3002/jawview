import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Logo } from '@/components/ui/Logo';
import { Disclaimer } from '@/components/ui/Disclaimer';

/** Last pill position: the next page's header starts there and slides to its own item. */
let lastPill: { x: number; w: number } | null = null;

const NAV = [
  { to: '/dashboard', key: 'dashboard', desktopOnly: false },
  { to: '/xray', key: 'xray', desktopOnly: false },
  { to: '/cases', key: 'cases', desktopOnly: false },
  { to: '/workspace', key: 'workspace', desktopOnly: true },
  { to: '/settings', key: 'settings', desktopOnly: false },
] as const;

/**
 * Header for app pages (Home, Cases, Settings): glass over the page, a lit pill slides to the
 * active item. The language lives in Settings, not here.
 */
export function AppHeader() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const navRef = useRef<HTMLElement>(null);
  const [pill, setPill] = useState(lastPill);
  const [animate, setAnimate] = useState(false);

  useLayoutEffect(() => {
    let raf = 0;
    const measure = () => {
      const nav = navRef.current;
      const el = nav?.querySelector<HTMLElement>('a[aria-current="page"]');
      const next = !nav || !el || el.offsetParent === null ? null : { x: el.offsetLeft, w: el.offsetWidth };
      lastPill = next;
      setPill(next);
    };
    if (lastPill) {
      // paint once at the previous page's position, then slide
      raf = requestAnimationFrame(() => {
        setAnimate(true);
        measure();
      });
    } else measure();
    const onResize = () => {
      setAnimate(false);
      measure();
    };
    window.addEventListener('resize', onResize);
    // the font may swap in after the first paint and change widths
    void document.fonts?.ready.then(measure);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [pathname, t]);

  return (
    <header className="glass sticky top-0 z-30 border-0 shadow-none">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-6 max-sm:gap-3 max-sm:px-4">
        <Logo to="/dashboard" wordmarkOnPhone={false} />
        <nav
          ref={navRef}
          aria-label={t('pages.nav.label')}
          className="jv-scroll relative flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto max-sm:gap-0"
        >
          {pill && (
            <span
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-0 h-8 rounded-lg border border-white/10 bg-white/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
              style={{
                width: pill.w,
                transform: `translate(${pill.x}px, -50%)`,
                transition: animate ? 'transform 280ms var(--jv-ease-out), width 280ms var(--jv-ease-out)' : 'none',
              }}
            />
          )}
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              data-testid={`nav-${n.key}`}
              className={({ isActive }) =>
                `relative z-[1] flex h-8 items-center rounded-lg px-3 text-[13px] font-medium whitespace-nowrap transition-colors duration-200 max-sm:px-2 ${
                  n.desktopOnly ? 'max-sm:hidden ' : ''
                }${isActive ? 'text-fg' : 'text-fg-2 hover:text-fg'}`
              }
            >
              {t(`common.nav.${n.key}`)}
            </NavLink>
          ))}
        </nav>
      </div>
      <div className="hairline absolute inset-x-0 bottom-0" aria-hidden />
    </header>
  );
}

/** Page frame for simple app pages: title + optional lead, content, one quiet disclaimer line. */
export function AppPage({
  title,
  lead,
  actions,
  children,
  wide = false,
}: {
  title?: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="relative flex min-h-full flex-col bg-bg">
      {/* a faint pool of cold light at the top of every app page */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_100%_at_50%_0%,rgba(70,120,210,0.13),transparent_70%)]"
      />
      <AppHeader />
      <main className={`relative mx-auto w-full ${wide ? 'max-w-6xl' : 'max-w-5xl'} flex-1 px-6 pt-12 pb-14 max-sm:px-4 max-sm:pt-7`}>
        {title && (
          <div className="jv-stagger mb-9 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-gradient text-[30px] leading-[1.15] font-semibold tracking-[-0.03em] max-sm:text-[26px]">{title}</h1>
              {lead && (
                <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-fg-2" style={{ ['--i' as string]: 1 }}>
                  {lead}
                </p>
              )}
            </div>
            {actions}
          </div>
        )}
        {children}
      </main>
      <footer className={`relative mx-auto w-full ${wide ? 'max-w-6xl' : 'max-w-5xl'} px-6 max-sm:px-4`}>
        <div className="hairline" aria-hidden />
        <div className="py-5">
          <Disclaimer />
        </div>
      </footer>
    </div>
  );
}

export default AppHeader;
