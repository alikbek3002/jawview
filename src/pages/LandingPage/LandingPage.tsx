import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Check, Menu, Minus, Stethoscope, UserRound, X } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { setLanguage, type LanguageCode } from '@/i18n';
import { CountUp, Reveal, SplitWords, spotlight, useInView } from '@/components/motion';
// below the fold: loaded after the hero so the first screen paints without three.js geometry code
const XrayStory = lazy(() => import('./XrayStory').then((m) => ({ default: m.XrayStory })));
const Bento = lazy(() => import('./Bento').then((m) => ({ default: m.Bento })));
import './landing.css';

const JawScene = lazy(() => import('@/features/viewer3d/JawScene'));

const NAV = [
  { href: '#how', key: 'how' },
  { href: '#privacy', key: 'privacy' },
  { href: '#audience', key: 'audience' },
  { href: '#plan', key: 'plan' },
] as const;

const ROADMAP = ['v01', 'v02', 'v03', 'v04', 'v05', 'v06'] as const;
const LANGS: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'ru', label: 'Русский' },
  { code: 'kg', label: 'Кыргызча' },
];

function SectionHead({ eyebrow, title, lead, center = false }: { eyebrow?: string; title: string; lead?: string; center?: boolean }) {
  return (
    <Reveal className={`max-w-2xl ${center ? 'mx-auto text-center' : ''}`}>
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h2 className="text-gradient mt-5 text-[44px] leading-[1.05] font-semibold tracking-[-0.035em] max-sm:text-[30px]">{title}</h2>
      {lead && <p className="mt-4 text-[17px] leading-relaxed text-fg-2 max-sm:text-[15px]">{lead}</p>}
    </Reveal>
  );
}

function Section({ id, children, className = '' }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`relative scroll-mt-20 ${className}`}>
      <div className="mx-auto max-w-6xl px-6 py-28 max-sm:px-4 max-sm:py-20">{children}</div>
    </section>
  );
}

/* ---------------- header ---------------- */

function Header() {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <header className="lp-header fixed inset-x-0 top-0 z-40 px-4 pt-3 max-sm:px-3 max-sm:pt-2" data-scrolled={scrolled}>
      <div className="lp-header-bar glass mx-auto flex h-14 max-w-6xl items-center gap-8 rounded-[16px] px-4 pl-5 max-sm:h-12 max-sm:gap-3 max-sm:pl-4">
        <Logo />
        <nav aria-label={t('landing.nav.label')} className="hidden flex-1 items-center gap-1 md:flex">
          {NAV.map((n) => (
            <a
              key={n.key}
              href={n.href}
              className="rounded-[8px] px-3 py-1.5 text-[13.5px] text-fg-2 transition-colors duration-200 hover:bg-white/[0.05] hover:text-fg"
            >
              {t(`landing.nav.${n.key}`)}
            </a>
          ))}
        </nav>
        <div className="flex flex-1 items-center justify-end gap-2 md:flex-none">
          <Link to="/dashboard" data-testid="header-launch" className="btn btn-primary max-sm:hidden">
            {t('common.launchApp')}
            <ArrowRight size={14} className="jv-arrow" aria-hidden />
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
        <nav className="lp-menu glass mx-auto mt-2 max-w-6xl rounded-[16px] p-2 md:hidden" aria-label={t('landing.nav.label')}>
          {NAV.map((n) => (
            <a key={n.key} href={n.href} onClick={() => setMenuOpen(false)} className="block rounded-[10px] px-3 py-3 text-[15px] text-fg-2 active:bg-white/5">
              {t(`landing.nav.${n.key}`)}
            </a>
          ))}
          <Link to="/dashboard" className="btn btn-primary btn-lg mt-1 w-full">
            {t('common.launchApp')}
          </Link>
        </nav>
      )}
    </header>
  );
}

/* ---------------- hero ---------------- */

function HeroStage() {
  const { t } = useTranslation();
  const { ref, inView } = useInView<HTMLDivElement>('0px');
  return (
    <div ref={ref} className="lp-stage-in relative h-[600px] max-lg:h-[480px] max-sm:h-[360px]" data-testid="hero-stage">
      <div className="lp-halo" aria-hidden />
      <div className="lp-ring" aria-hidden />
      <Suspense fallback={<div className="h-full w-full" />}>
        <JawScene variant="hero" showSyntheticLabel={false} paused={!inView} className="lp-free h-full w-full" />
      </Suspense>
      <span className="lp-chip glass top-[14%] left-[2%] max-sm:top-[4%] max-sm:left-0" style={{ animationDelay: '1500ms, 1500ms' }}>
        <i style={{ background: 'var(--jv-accent-2)' }} />
        {t('showcase.hero.chipTeeth')}
      </span>
      <span className="lp-chip glass top-[30%] right-[0%] max-sm:top-auto max-sm:right-0 max-sm:bottom-[16%]" style={{ animationDelay: '1700ms, 2200ms' }}>
        <i style={{ background: 'var(--jv-ok)' }} />
        {t('showcase.hero.chipOffline')}
      </span>
      <span className="lp-chip glass bottom-[8%] left-[10%] max-sm:bottom-[2%] max-sm:left-0" style={{ animationDelay: '1900ms, 3100ms' }}>
        <i style={{ background: 'var(--jv-implant)' }} />
        {t('showcase.hero.chipEstimate')}
      </span>
    </div>
  );
}

function Hero() {
  const { t } = useTranslation();
  return (
    <section className="relative isolate flex min-h-[100svh] items-center overflow-hidden" data-testid="landing-hero">
      <div className="lp-backdrop" aria-hidden>
        <div className="lp-glow" />
        <div className="lp-beam" />
        <div className="lp-grid" />
        <div className="lp-noise" />
        <div className="lp-fade-bottom" />
      </div>
      <div className="mx-auto grid w-full max-w-6xl items-center gap-4 px-6 pt-28 pb-20 max-sm:px-4 max-sm:pt-24 max-sm:pb-10 lg:grid-cols-[1.08fr_1fr]">
        <div className="relative z-[1]">
          <span className="eyebrow jv-pop" style={{ animationDelay: '150ms' }}>
            <span className="jv-live-dot" aria-hidden />
            {t('common.version')}
          </span>
          <h1 className="mt-6 text-[60px] leading-[1.03] font-semibold tracking-[-0.045em] max-lg:text-[54px] max-sm:mt-5 max-sm:text-[38px]">
            <SplitWords text={t('showcase.hero.line1')} className="block" wordClassName="text-gradient pb-[0.06em]" baseDelay={250} />
            <SplitWords text={t('showcase.hero.line2')} className="block" wordClassName="text-accent-gradient pb-[0.06em]" baseDelay={450} />
          </h1>
          <p className="jv-word mt-6 max-w-xl text-[17.5px] leading-relaxed text-fg-2 max-sm:text-[15.5px]" style={{ animationDelay: '750ms' }}>
            {t('landing.hero.sub')}
          </p>
          <div className="jv-word mt-9 flex flex-wrap gap-3 max-sm:mt-7" style={{ animationDelay: '900ms' }}>
            <Link to="/xray" data-testid="hero-xray" className="btn btn-primary btn-lg max-sm:w-full">
              {t('landing.hero.xray')}
              <ArrowRight size={16} className="jv-arrow" aria-hidden />
            </Link>
            <Link to="/workspace" data-testid="hero-launch" className="btn btn-glass btn-lg max-sm:w-full">
              {t('landing.hero.launch')}
            </Link>
          </div>
          <p className="jv-word mt-7 max-w-md text-[12.5px] leading-relaxed text-fg-3" style={{ animationDelay: '1050ms' }}>
            {t('common.disclaimer')}
          </p>
        </div>
        <div className="relative">
          <HeroStage />
          <p className="mt-2 text-center text-[12px] text-fg-3">{t('showcase.hero.synthetic')}</p>
        </div>
      </div>
      <a
        href="#how"
        className="jv-fade absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-[12px] text-fg-3 transition-colors hover:text-fg-2 max-sm:hidden"
        style={{ animationDelay: '2200ms' }}
      >
        {t('showcase.hero.scroll')}
        <span className="lp-cue-line" aria-hidden />
      </a>
    </section>
  );
}

/* ---------------- sections ---------------- */

function Stats() {
  const { t } = useTranslation();
  const items = [
    { v: 32, k: 'teeth' },
    { v: 4, k: 'steps' },
    { v: 3, k: 'languages' },
    { v: 0, k: 'uploads' },
  ];
  return (
    <section className="relative">
      <div className="mx-auto max-w-6xl px-6 max-sm:px-4">
        <div className="hairline" />
        <div className="grid grid-cols-4 gap-6 py-14 max-md:grid-cols-2 max-sm:gap-y-10 max-sm:py-12">
          {items.map((it, i) => (
            <Reveal key={it.k} i={i} className="text-center">
              <div className="text-gradient text-[56px] leading-none font-semibold tracking-[-0.04em] max-sm:text-[44px]">
                <CountUp value={it.v} />
              </div>
              <div className="mx-auto mt-3 max-w-[14rem] text-[13.5px] text-fg-2">{t(`showcase.stats.${it.k}`)}</div>
            </Reveal>
          ))}
        </div>
        <div className="hairline" />
      </div>
    </section>
  );
}

function Honest() {
  const { t } = useTranslation();
  return (
    <Section>
      <SectionHead eyebrow={t('showcase.honest.eyebrow')} title={t('showcase.honest.title')} lead={t('landing.xray.lead')} />
      <div className="mt-14 grid gap-4 md:grid-cols-2">
        <Reveal i={0}>
          <div className="card h-full p-7 max-sm:p-5">
            <h3 className="flex items-center gap-2.5 text-[17px] font-semibold text-fg">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ok/15 text-ok">
                <Check size={15} strokeWidth={2.25} aria-hidden />
              </span>
              {t('landing.xray.canTitle')}
            </h3>
            <ul className="mt-5 space-y-3 text-[14.5px]">
              {(['a', 'b', 'c', 'd'] as const).map((k) => (
                <li key={k} className="flex gap-3 text-fg-2">
                  <Check size={16} strokeWidth={1.75} className="mt-0.5 shrink-0 text-ok/80" aria-hidden />
                  {t(`landing.xray.can.${k}`)}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
        <Reveal i={1}>
          <div className="card h-full p-7 max-sm:p-5">
            <h3 className="flex items-center gap-2.5 text-[17px] font-semibold text-fg">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.07] text-fg-2">
                <Minus size={15} strokeWidth={2.25} aria-hidden />
              </span>
              {t('landing.xray.cannotTitle')}
            </h3>
            <ul className="mt-5 space-y-3 text-[14.5px]">
              {(['a', 'b', 'c'] as const).map((k) => (
                <li key={k} className="flex gap-3 text-fg-2">
                  <Minus size={16} strokeWidth={1.75} className="mt-0.5 shrink-0 text-fg-3" aria-hidden />
                  {t(`landing.xray.cannot.${k}`)}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
      <Reveal className="mt-10 flex flex-wrap items-center justify-between gap-6">
        <p className="max-w-3xl border-l-2 border-accent/60 pl-4 text-[15px] leading-relaxed text-fg" data-testid="landing-xray-limit">
          {t('landing.xray.limit')}
        </p>
        <Link to="/xray" data-testid="landing-xray-cta" className="btn btn-primary btn-lg">
          {t('landing.xray.cta')}
          <ArrowRight size={16} className="jv-arrow" aria-hidden />
        </Link>
      </Reveal>
    </Section>
  );
}

function Audience() {
  const { t } = useTranslation();
  return (
    <Section id="audience">
      <SectionHead eyebrow={t('showcase.audience.eyebrow')} title={t('landing.audience.title')} />
      <div className="mt-14 grid gap-4 md:grid-cols-2">
        {(['doctors', 'patients'] as const).map((a, i) => (
          <Reveal key={a} i={i} id={a} className="scroll-mt-24">
            <div className="card card-interactive flex h-full flex-col overflow-hidden" onPointerMove={spotlight}>
              <div className="relative z-[1] p-7 pb-0 max-sm:p-5 max-sm:pb-0">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-[9px] border border-line-strong bg-white/[0.04] text-accent">
                    {a === 'doctors' ? <Stethoscope size={17} strokeWidth={1.75} /> : <UserRound size={17} strokeWidth={1.75} />}
                  </span>
                  <h3 className="text-[20px] font-semibold tracking-[-0.02em] text-fg">{t(`landing.audience.${a}.title`)}</h3>
                </div>
                <p className="mt-3 text-[14.5px] text-fg-2">{t(`landing.audience.${a}.lead`)}</p>
                <ul className="mt-4 space-y-2 text-[14px]">
                  {(['a', 'b', 'c'] as const).map((p) => (
                    <li key={p} className="flex gap-2.5 text-fg-2">
                      <Check size={16} strokeWidth={1.75} className="mt-0.5 shrink-0 text-accent/80" aria-hidden />
                      {t(`landing.audience.${a}.items.${p}`)}
                    </li>
                  ))}
                </ul>
                <Link
                  to={a === 'doctors' ? '/workspace' : '/patient'}
                  className="group mt-5 inline-flex items-center gap-1.5 text-[14px] font-medium text-accent"
                >
                  {t(`landing.audience.${a}.cta`)}
                  <ArrowRight size={14} className="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </div>
              <div className="relative z-[1] mt-7 flex-1 px-7 max-sm:px-5">
                <ShotImage src={`/landing/${a === 'doctors' ? 'workspace' : 'patient'}.webp`} />
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

function ShotImage({ src }: { src: string }) {
  const [ok, setOk] = useState(true);
  if (!ok) return null;
  return (
    <div className="lp-shot overflow-hidden rounded-t-[12px] border border-b-0 border-line-strong shadow-[0_-20px_60px_-20px_rgba(80,140,255,0.25)]">
      <img src={src} alt="" loading="lazy" decoding="async" className="block w-full" onError={() => setOk(false)} draggable={false} />
    </div>
  );
}

function Roadmap() {
  const { t } = useTranslation();
  return (
    <Section id="plan">
      <SectionHead eyebrow={t('showcase.roadmap.eyebrow')} title={t('landing.tech.title')} lead={t('landing.tech.lead')} />
      <Reveal className="relative mt-16 max-lg:mt-12">
        {/* horizontal line (desktop) */}
        <div className="absolute top-[7px] right-0 left-0 h-px bg-line-strong max-lg:hidden" aria-hidden />
        <div className="lp-road-fill absolute top-[7px] left-0 h-px w-[calc(100%/6*1.5)] bg-gradient-to-r from-accent-2 to-accent-strong max-lg:hidden" aria-hidden />
        {/* vertical line (phone/tablet) */}
        <div className="absolute top-0 bottom-0 left-[7px] w-px bg-line-strong lg:hidden" aria-hidden />
        <div className="lp-road-fill-y absolute top-0 left-[7px] h-[30%] w-px bg-gradient-to-b from-accent-2 to-accent-strong lg:hidden" aria-hidden />
        <ol className="grid gap-8 lg:grid-cols-6 lg:gap-5">
          {ROADMAP.map((k, i) => (
            <li key={k} className="relative max-lg:pl-8">
              <span
                className={`absolute top-0 flex h-[15px] w-[15px] items-center justify-center rounded-full border max-lg:left-0 ${
                  i === 1
                    ? 'border-accent-2 bg-accent-strong shadow-[0_0_0_5px_rgba(61,126,255,0.18),0_0_22px_rgba(124,224,255,0.7)]'
                    : i < 1
                      ? 'border-accent/70 bg-accent/40'
                      : 'border-line-strong bg-bg'
                }`}
                aria-hidden
              />
              <div className="lg:pt-8">
                <div className={`tabular text-[13px] font-semibold ${i <= 1 ? 'text-accent' : 'text-fg-3'}`}>
                  {t(`landing.tech.roadmap.${k}.v`)}
                  {i === 1 && <span className="ml-2 font-normal text-fg-2">· {t('landing.tech.now')}</span>}
                </div>
                <div className={`mt-1.5 text-[14.5px] font-medium ${i <= 1 ? 'text-fg' : 'text-fg-2'}`}>{t(`landing.tech.roadmap.${k}.title`)}</div>
                <div className="mt-1 text-[13px] leading-relaxed text-fg-3">{t(`landing.tech.roadmap.${k}.desc`)}</div>
              </div>
            </li>
          ))}
        </ol>
      </Reveal>
      <Reveal className="card mt-14 grid gap-4 p-7 md:grid-cols-[auto_1fr] md:items-start max-sm:p-5">
        <span className="eyebrow w-fit">{t('landing.tech.nextTitle')}</span>
        <div>
          <p className="text-[15px] leading-relaxed text-fg-2">{t('landing.tech.next')}</p>
          <p className="mt-3 text-[13.5px] leading-relaxed text-fg-3">{t('landing.tech.offline')}</p>
        </div>
      </Reveal>
    </Section>
  );
}

function FinalCta() {
  const { t } = useTranslation();
  return (
    <section className="relative isolate overflow-hidden">
      <div
        className="absolute inset-x-0 top-1/2 -z-10 mx-auto h-[420px] max-w-3xl -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(61,126,255,0.25),transparent)] blur-2xl"
        aria-hidden
      />
      <div className="mx-auto max-w-6xl px-6 py-32 text-center max-sm:px-4 max-sm:py-24">
        <Reveal>
          <h2 className="text-gradient text-[60px] leading-[1.02] font-semibold tracking-[-0.045em] max-sm:text-[38px]">{t('showcase.final.title')}</h2>
          <p className="mx-auto mt-5 max-w-xl text-[17px] leading-relaxed text-fg-2 max-sm:text-[15px]">{t('showcase.final.lead')}</p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link to="/xray" className="btn btn-primary btn-lg">
              {t('landing.hero.xray')}
              <ArrowRight size={16} className="jv-arrow" aria-hidden />
            </Link>
            <Link to="/dashboard" className="btn btn-glass btn-lg">
              {t('common.launchApp')}
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Footer() {
  const { t, i18n } = useTranslation();
  return (
    <footer className="relative">
      <div className="mx-auto max-w-6xl px-6 max-sm:px-4">
        <div className="hairline" />
        <div className="flex flex-col gap-4 py-8 text-[13px] text-fg-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Logo />
            <span>
              {t('common.team')} · {t('landing.footer.country')} · {t('common.version')}
            </span>
          </div>
          <div className="seg w-fit" role="group" aria-label={t('common.language')}>
            {LANGS.map((l) => (
              <button
                key={l.code}
                type="button"
                data-testid={`landing-lang-${l.code}`}
                aria-pressed={i18n.language === l.code}
                onClick={() => setLanguage(l.code)}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
        <div className="pb-10 text-[12px] text-fg-3">{t('common.disclaimer')}</div>
      </div>
    </footer>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-full bg-bg text-fg">
      <Header />
      <main>
        <Hero />
        <Suspense fallback={<section id="how" className="h-[420vh] max-md:h-[380vh]" />}>
          <XrayStory />
        </Suspense>
        <Stats />
        <Suspense fallback={<section id="privacy" className="min-h-[900px]" />}>
          <Bento />
        </Suspense>
        <Honest />
        <Audience />
        <Roadmap />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
