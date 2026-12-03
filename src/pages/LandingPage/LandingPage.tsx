import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Check, Menu, Minus, X } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { setLanguage, type LanguageCode } from '@/i18n';
import { generateSyntheticPanoramic } from '@/engines/xray/syntheticPanoramic';

const JawScene = lazy(() => import('@/features/viewer3d/JawScene'));

const NAV = [
  { href: '#how', key: 'how' },
  { href: '#privacy', key: 'privacy' },
  { href: '#audience', key: 'audience' },
  { href: '#plan', key: 'plan' },
] as const;

const ROADMAP = ['v01', 'v02', 'v03', 'v04', 'v05', 'v06'] as const;
const XRAY_STEPS = ['load', 'calibrate', 'annotate', 'generate'] as const;
const LANGS: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'ru', label: 'Русский' },
  { code: 'kg', label: 'Кыргызча' },
];

function SectionHead({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="max-w-2xl">
      <h2 className="text-[28px] leading-tight font-semibold text-fg max-sm:text-[24px]">{title}</h2>
      {lead && <p className="mt-3 text-[16px] leading-relaxed text-fg-2">{lead}</p>}
    </div>
  );
}

function Section({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-14 border-t border-line">
      <div className="mx-auto max-w-5xl px-6 py-20 max-sm:px-4 max-sm:py-14">{children}</div>
    </section>
  );
}

function usePrefersReducedMotion() {
  const [reduced] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  return reduced;
}

/**
 * The idea in one picture: the (synthetic) panoramic X-ray turns into the 3D model and back.
 * Auto-plays until the visitor picks a side; static when reduced motion is requested.
 */
function HeroMorph() {
  const { t } = useTranslation();
  const reduced = usePrefersReducedMotion();
  const [url, setUrl] = useState<string | null>(null);
  const [side, setSide] = useState<'xray' | 'model'>('xray');
  const [auto, setAuto] = useState(!reduced);

  useEffect(() => {
    let alive = true;
    let made: string | null = null;
    generateSyntheticPanoramic()
      .then((f) => {
        if (!alive) return;
        made = URL.createObjectURL(f);
        setUrl(made);
      })
      .catch(() => setSide('model'));
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, []);

  useEffect(() => {
    if (!auto || !url) return;
    const id = window.setInterval(() => setSide((s) => (s === 'xray' ? 'model' : 'xray')), 4200);
    return () => window.clearInterval(id);
  }, [auto, url]);

  const pick = (s: 'xray' | 'model') => {
    setAuto(false);
    setSide(s);
  };

  return (
    <figure className="m-0" data-testid="hero-morph" data-side={side}>
      <div className="relative h-[380px] overflow-hidden rounded-lg border border-line bg-bg-2 max-sm:h-[300px]">
        <Suspense fallback={<div className="h-full w-full bg-bg-2" />}>
          <JawScene variant="hero" showSyntheticLabel={false} className="h-full w-full" />
        </Suspense>
        {url && (
          <div
            className={`absolute inset-0 flex items-center justify-center bg-[#0c0c0d] p-4 transition-opacity duration-700 ease-out ${
              side === 'xray' ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            <img src={url} alt={t('landing.hero.morph.alt')} className="max-h-full max-w-full rounded-sm" draggable={false} />
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="seg" role="group" aria-label={t('landing.hero.morph.label')}>
          <button type="button" aria-pressed={side === 'xray'} onClick={() => pick('xray')} disabled={!url}>
            {t('landing.hero.morph.xray')}
          </button>
          <button type="button" aria-pressed={side === 'model'} onClick={() => pick('model')}>
            {t('landing.hero.morph.model')}
          </button>
        </div>
        <figcaption className="text-[12px] text-fg-3">{t('landing.hero.morph.caption')}</figcaption>
      </div>
    </figure>
  );
}

export default function LandingPage() {
  const { t, i18n } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-full bg-bg text-fg">
      <header className="sticky top-0 z-30 border-b border-line bg-bg">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-8 px-6 max-sm:px-4">
          <Logo />
          <nav aria-label={t('landing.nav.label')} className="hidden flex-1 items-center gap-6 md:flex">
            {NAV.map((n) => (
              <a key={n.key} href={n.href} className="text-[13px] text-fg-2 transition-colors hover:text-fg">
                {t(`landing.nav.${n.key}`)}
              </a>
            ))}
          </nav>
          <div className="flex flex-1 items-center justify-end gap-2 md:flex-none">
            <Link to="/dashboard" data-testid="header-launch" className="btn max-sm:hidden">
              {t('common.launchApp')}
            </Link>
            <button
              type="button"
              className="btn btn-ghost btn-icon md:hidden"
              aria-label={t('landing.nav.menu')}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav className="border-t border-line px-4 py-2 md:hidden" aria-label={t('landing.nav.label')}>
            {NAV.map((n) => (
              <a key={n.key} href={n.href} onClick={() => setMenuOpen(false)} className="block py-2.5 text-[15px] text-fg-2">
                {t(`landing.nav.${n.key}`)}
              </a>
            ))}
            <Link to="/dashboard" className="block py-2.5 text-[15px] font-medium text-accent">
              {t('common.launchApp')}
            </Link>
          </nav>
        )}
      </header>

      {/* hero: the X-ray → 3D idea first */}
      <section className="mx-auto grid max-w-5xl items-center gap-12 px-6 pt-16 pb-20 max-sm:gap-8 max-sm:px-4 max-sm:pt-8 max-sm:pb-12 lg:grid-cols-[1fr_1.05fr]">
        <div>
          <p className="mb-4 text-[13px] text-fg-3">{t('common.version')}</p>
          <h1 className="text-[40px] leading-[1.12] font-semibold text-fg max-sm:text-[30px]">{t('landing.hero.title')}</h1>
          <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-fg-2">{t('landing.hero.sub')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/xray" data-testid="hero-xray" className="btn btn-primary btn-lg">
              {t('landing.hero.xray')}
            </Link>
            <Link to="/workspace" data-testid="hero-launch" className="btn btn-lg">
              {t('landing.hero.launch')}
            </Link>
          </div>
          <p className="mt-6 text-[13px] text-fg-3">{t('common.disclaimer')}</p>
        </div>
        <HeroMorph />
      </section>

      {/* how it works */}
      <Section id="how">
        <SectionHead title={t('landing.xray.title')} lead={t('landing.xray.lead')} />

        <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {XRAY_STEPS.map((k, i) => (
            <li key={k}>
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-line-strong text-[13px] font-semibold text-fg">{i + 1}</span>
              <h3 className="mt-3 text-[15px] font-semibold text-fg">{t(`landing.xray.steps.${k}.title`)}</h3>
              <p className="mt-1 text-[14px] leading-relaxed text-fg-2">{t(`landing.xray.steps.${k}.desc`)}</p>
            </li>
          ))}
        </ol>

        <div className="mt-14 grid gap-10 md:grid-cols-2">
          <div>
            <h3 className="text-[16px] font-semibold text-fg">{t('landing.xray.canTitle')}</h3>
            <ul className="mt-3 space-y-2.5 text-[14px]">
              {(['a', 'b', 'c', 'd'] as const).map((k) => (
                <li key={k} className="flex gap-2.5 text-fg-2">
                  <Check size={16} className="mt-0.5 shrink-0 text-fg-3" aria-hidden />
                  {t(`landing.xray.can.${k}`)}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-[16px] font-semibold text-fg">{t('landing.xray.cannotTitle')}</h3>
            <ul className="mt-3 space-y-2.5 text-[14px]">
              {(['a', 'b', 'c'] as const).map((k) => (
                <li key={k} className="flex gap-2.5 text-fg-2">
                  <Minus size={16} className="mt-0.5 shrink-0 text-fg-3" aria-hidden />
                  {t(`landing.xray.cannot.${k}`)}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="mt-12 max-w-3xl border-l-2 border-line-strong pl-4 text-[14px] leading-relaxed text-fg" data-testid="landing-xray-limit">
          {t('landing.xray.limit')}
        </p>

        <Link to="/xray" data-testid="landing-xray-cta" className="btn btn-primary btn-lg mt-8">
          {t('landing.xray.cta')}
        </Link>
      </Section>

      {/* privacy */}
      <Section id="privacy">
        <div className="grid gap-10 lg:grid-cols-2">
          <SectionHead title={t('landing.privacy.title')} lead={t('landing.privacy.lead')} />
          <ul className="divide-y divide-line border-y border-line">
            {(['local', 'uploads', 'analytics', 'accounts', 'storage'] as const).map((k) => (
              <li key={k} className="py-3">
                <div className="text-[14px] text-fg">{t(`landing.privacy.items.${k}.title`)}</div>
                <div className="text-[14px] text-fg-3">{t(`landing.privacy.items.${k}.desc`)}</div>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* doctors & patients */}
      <Section id="audience">
        <SectionHead title={t('landing.audience.title')} />
        <div className="mt-10 grid gap-10 md:grid-cols-2">
          {(['doctors', 'patients'] as const).map((a) => (
            <div key={a} id={a} className="scroll-mt-20">
              <h3 className="text-[18px] font-semibold text-fg">{t(`landing.audience.${a}.title`)}</h3>
              <p className="mt-1.5 text-[14px] text-fg-2">{t(`landing.audience.${a}.lead`)}</p>
              <ul className="mt-4 space-y-2 text-[14px]">
                {(['a', 'b', 'c'] as const).map((p) => (
                  <li key={p} className="flex gap-2.5 text-fg-2">
                    <Minus size={16} className="mt-0.5 shrink-0 text-fg-3" aria-hidden />
                    {t(`landing.audience.${a}.items.${p}`)}
                  </li>
                ))}
              </ul>
              <Link
                to={a === 'doctors' ? '/workspace' : '/patient'}
                className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-medium text-accent hover:underline"
              >
                {t(`landing.audience.${a}.cta`)}
                <ArrowRight size={14} aria-hidden />
              </Link>
            </div>
          ))}
        </div>
      </Section>

      {/* plan */}
      <Section id="plan">
        <SectionHead title={t('landing.tech.title')} lead={t('landing.tech.lead')} />
        <div className="mt-10 grid gap-12 lg:grid-cols-[1.2fr_1fr]">
          <ol className="divide-y divide-line border-y border-line">
            {ROADMAP.map((k, i) => (
              <li key={k} className="grid grid-cols-[56px_1fr] gap-3 py-3">
                <span className={`text-[14px] tabular-nums ${i <= 1 ? 'font-semibold text-fg' : 'text-fg-3'}`}>{t(`landing.tech.roadmap.${k}.v`)}</span>
                <span>
                  <span className={`block text-[14px] ${i <= 1 ? 'text-fg' : 'text-fg-2'}`}>
                    {t(`landing.tech.roadmap.${k}.title`)}
                    {i === 1 && <span className="ml-2 text-[13px] text-fg-3">· {t('landing.tech.now')}</span>}
                  </span>
                  <span className="block text-[13px] text-fg-3">{t(`landing.tech.roadmap.${k}.desc`)}</span>
                </span>
              </li>
            ))}
          </ol>
          <div>
            <h3 className="text-[16px] font-semibold text-fg">{t('landing.tech.nextTitle')}</h3>
            <p className="mt-2 text-[14px] leading-relaxed text-fg-2">{t('landing.tech.next')}</p>
            <p className="mt-3 text-[13px] leading-relaxed text-fg-3">{t('landing.tech.offline')}</p>
          </div>
        </div>
      </Section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-6 py-8 text-[13px] text-fg-3 max-sm:px-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Logo />
            <span>
              {t('common.team')} · {t('landing.footer.country')} · {t('common.version')}
            </span>
          </div>
          <div className="flex items-center gap-3" role="group" aria-label={t('common.language')}>
            {LANGS.map((l) => (
              <button
                key={l.code}
                type="button"
                data-testid={`landing-lang-${l.code}`}
                aria-pressed={i18n.language === l.code}
                onClick={() => setLanguage(l.code)}
                className={`rounded-sm hover:text-fg ${i18n.language === l.code ? 'text-fg' : ''}`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
        <div className="mx-auto max-w-5xl px-6 pb-8 text-[12px] text-fg-3 max-sm:px-4">{t('common.disclaimer')}</div>
      </footer>
    </div>
  );
}
