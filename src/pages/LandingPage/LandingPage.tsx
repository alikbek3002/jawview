import { Fragment, lazy, Suspense, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Check, Menu, X, Minus, ScanLine } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { FDI_LOWER, FDI_UPPER } from '@/data/demoAnatomy';

const JawScene = lazy(() => import('@/features/viewer3d/JawScene'));

const NAV = [
  { href: '#product', key: 'product' },
  { href: '#technology', key: 'technology' },
  { href: '#doctors', key: 'doctors' },
  { href: '#patients', key: 'patients' },
] as const;

const ROADMAP = ['v01', 'v02', 'v03', 'v04', 'v05', 'v06'] as const;
const XRAY_STEPS = ['load', 'calibrate', 'annotate', 'generate'] as const;
const STACK = ['react', 'three', 'state', 'i18n', 'dicom', 'ai'] as const;

function SectionHead({ index, title, lead }: { index: string; title: string; lead?: string }) {
  return (
    <div className="max-w-2xl">
      <div className="mb-3 font-mono text-[11px] tracking-widest text-fg-3">{index}</div>
      <h2 className="text-[26px] leading-tight font-semibold tracking-tight text-fg sm:text-[30px]">{title}</h2>
      {lead && <p className="mt-3 text-[15px] leading-relaxed text-fg-2">{lead}</p>}
    </div>
  );
}

function Section({ id, children, alt = false }: { id?: string; children: ReactNode; alt?: boolean }) {
  return (
    <section id={id} className={`scroll-mt-16 border-t border-line ${alt ? 'bg-bg-2' : ''}`}>
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">{children}</div>
    </section>
  );
}

function Tag({ children, tone = 'muted' }: { children: ReactNode; tone?: 'muted' | 'accent' | 'warn' }) {
  const c = tone === 'accent' ? 'border-accent/40 text-accent' : tone === 'warn' ? 'border-warn/40 text-warn' : 'border-line text-fg-3';
  return <span className={`rounded-sm border px-1.5 py-0.5 text-[10px] font-medium tracking-wide uppercase ${c}`}>{children}</span>;
}

/** Tiny FDI arch diagram built from the real numbering used in the demo. */
function FdiStrip() {
  return (
    <div className="overflow-x-auto font-mono text-[11px] text-fg-2" aria-hidden>
      {[FDI_UPPER, FDI_LOWER].map((row, r) => (
        <div key={r} className="flex gap-1 py-0.5">
          {row.map((n, i) => (
            <span
              key={n}
              className={`flex h-6 w-7 shrink-0 items-center justify-center rounded-sm border ${
                n === 36 ? 'border-accent/60 text-accent' : 'border-line'
              } ${i === 8 ? 'ml-2' : ''}`}
            >
              {n}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Schematic of the X-ray → 3D flow: panoramic → per-tooth annotation → parametric arch. Not real data. */
function XrayFlowDiagram() {
  const { t } = useTranslation();
  const teeth = Array.from({ length: 14 }, (_, i) => i);
  const panels = [
    {
      key: 'pano',
      svg: (
        <svg viewBox="0 0 160 90" className="h-full w-full" aria-hidden>
          <rect x="2" y="2" width="156" height="86" rx="4" className="fill-bg stroke-line" />
          <path d="M14 48 Q80 12 146 48" fill="none" className="stroke-fg-3" strokeDasharray="2 3" />
          {teeth.map((i) => {
            const x = 22 + i * 8.9;
            const lift = Math.sin((i / 13) * Math.PI) * 9;
            return (
              <g key={i} className="fill-fg-2/70">
                <rect x={x} y={34 - lift} width="6" height="12" rx="1.5" />
                <rect x={x} y={50 - lift} width="6" height="12" rx="1.5" />
              </g>
            );
          })}
          <line x1="12" y1="48" x2="148" y2="48" className="stroke-accent" strokeWidth="0.8" />
        </svg>
      ),
    },
    {
      key: 'annot',
      svg: (
        <svg viewBox="0 0 160 90" className="h-full w-full" aria-hidden>
          <rect x="2" y="2" width="156" height="86" rx="4" className="fill-bg stroke-line" />
          {[0, 1].map((r) =>
            Array.from({ length: 8 }, (_, i) => {
              const status = (r === 0 && i === 2) ? 'missing' : (r === 1 && i === 5) ? 'implant' : 'present';
              const x = 14 + i * 17.5;
              const y = 22 + r * 28;
              return (
                <g key={`${r}-${i}`}>
                  <rect
                    x={x}
                    y={y}
                    width="14"
                    height="18"
                    rx="2"
                    className={status === 'implant' ? 'fill-none stroke-accent' : status === 'missing' ? 'fill-none stroke-fg-3' : 'fill-fg-2/30 stroke-line'}
                    strokeDasharray={status === 'missing' ? '2 2' : undefined}
                  />
                  {status === 'implant' && <line x1={x + 7} y1={y + 3} x2={x + 7} y2={y + 15} className="stroke-accent" strokeWidth="1.5" />}
                </g>
              );
            }),
          )}
        </svg>
      ),
    },
    {
      key: 'model',
      svg: (
        <svg viewBox="0 0 160 90" className="h-full w-full" aria-hidden>
          <rect x="2" y="2" width="156" height="86" rx="4" className="fill-bg stroke-line" />
          <path d="M30 78 Q30 16 80 16 Q130 16 130 78" fill="none" className="stroke-fg-3" strokeWidth="10" strokeOpacity="0.25" />
          {teeth.map((i) => {
            const a = Math.PI * (0.05 + (i / 13) * 0.9);
            const cx = 80 - Math.cos(a) * 50;
            const cy = 78 - Math.sin(a) * 60;
            return <ellipse key={i} cx={cx} cy={cy} rx="4" ry="3.4" className={i === 9 ? 'fill-accent' : 'fill-fg-2/80'} />;
          })}
        </svg>
      ),
    },
  ] as const;

  return (
    <figure className="m-0" aria-label={t('landing.xray.diagram.label')}>
      <div className="flex items-start">
        {panels.map((p, i) => (
          <Fragment key={p.key}>
            <div className="min-w-0 flex-1">
              <div className="aspect-[16/9] rounded-md border border-line bg-bg-2 p-1 sm:p-1.5">{p.svg}</div>
              <div className="mt-1.5 truncate font-mono text-[10.5px] text-fg-3 sm:text-[11px]">{t(`landing.xray.diagram.${p.key}`)}</div>
            </div>
            {i < panels.length - 1 && <ArrowRight size={14} className="mx-1 mt-[7%] shrink-0 text-fg-3 sm:mx-2" aria-hidden />}
          </Fragment>
        ))}
      </div>
    </figure>
  );
}

function XraySection() {
  const { t } = useTranslation();
  return (
    <Section id="xray">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <SectionHead index="01" title={t('landing.xray.title')} lead={t('landing.xray.lead')} />
        <Tag tone="accent">{t('landing.xray.badge')}</Tag>
      </div>

      <div className="mt-10">
        <XrayFlowDiagram />
      </div>

      <ol className="mt-8 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {XRAY_STEPS.map((k, i) => (
          <li key={k} className="bg-bg p-4">
            <span className="font-mono text-[12px] text-accent">{String(i + 1).padStart(2, '0')}</span>
            <h3 className="mt-2 text-[15px] font-semibold">{t(`landing.xray.steps.${k}.title`)}</h3>
            <p className="mt-1 text-[13.5px] leading-relaxed text-fg-2">{t(`landing.xray.steps.${k}.desc`)}</p>
          </li>
        ))}
      </ol>

      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <div>
          <h3 className="mb-2 text-[12px] font-semibold tracking-wide text-fg-2 uppercase">{t('landing.xray.canTitle')}</h3>
          <ul className="divide-y divide-line border-y border-line text-[14px]">
            {(['a', 'b', 'c', 'd'] as const).map((k) => (
              <li key={k} className="flex gap-2.5 py-2 text-fg">
                <Check size={15} className="mt-0.5 shrink-0 text-accent" aria-hidden />
                {t(`landing.xray.can.${k}`)}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-2 text-[12px] font-semibold tracking-wide text-fg-2 uppercase">{t('landing.xray.cannotTitle')}</h3>
          <ul className="divide-y divide-line border-y border-line text-[14px]">
            {(['a', 'b', 'c'] as const).map((k) => (
              <li key={k} className="flex gap-2.5 py-2 text-fg-2">
                <X size={15} className="mt-0.5 shrink-0 text-warn" aria-hidden />
                {t(`landing.xray.cannot.${k}`)}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="mt-8 max-w-3xl border-l-2 border-warn/60 pl-3 text-[13.5px] leading-relaxed text-warn/90" data-testid="landing-xray-limit">
        {t('landing.xray.limit')}
      </p>
      <p className="mt-3 max-w-3xl text-[13px] leading-relaxed text-fg-2">{t('landing.xray.next')}</p>

      <Link
        to="/xray"
        data-testid="landing-xray-cta"
        className="mt-6 inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2.5 text-[14px] font-medium text-bg transition-opacity hover:opacity-90"
      >
        {t('landing.xray.cta')}
        <ArrowRight size={15} aria-hidden />
      </Link>
    </Section>
  );
}

export default function LandingPage() {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-full bg-bg text-fg">
      {/* header */}
      <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Logo />
          <nav aria-label={t('landing.nav.label')} className="hidden flex-1 items-center gap-1 md:flex">
            {NAV.map((n) => (
              <a key={n.key} href={n.href} className="rounded-md px-2.5 py-1.5 text-[13px] text-fg-2 transition-colors hover:text-fg">
                {t(`landing.nav.${n.key}`)}
              </a>
            ))}
          </nav>
          <div className="flex flex-1 items-center justify-end gap-3 md:flex-none">
            <LanguageSwitcher />
            <Link
              to="/dashboard"
              data-testid="header-launch"
              className="hidden rounded-md border border-line px-3 py-1.5 text-[13px] font-medium text-fg transition-colors hover:border-accent/60 sm:block"
            >
              {t('common.launchApp')}
            </Link>
            <button
              type="button"
              className="rounded-md p-1.5 text-fg-2 md:hidden"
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
              <a key={n.key} href={n.href} onClick={() => setMenuOpen(false)} className="block py-2 text-[14px] text-fg-2">
                {t(`landing.nav.${n.key}`)}
              </a>
            ))}
            <Link to="/dashboard" className="block py-2 text-[14px] font-medium text-accent">
              {t('common.launchApp')}
            </Link>
          </nav>
        )}
      </header>

      {/* hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:pt-20 lg:pb-24">
        <div>
          <div className="mb-5 flex items-center gap-2 text-[12px] text-fg-2">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
            {t('common.version')}
          </div>
          <h1 className="text-[36px] leading-[1.08] font-semibold tracking-tight sm:text-[48px] lg:text-[52px]">
            {t('landing.hero.title1')}
            <br />
            <span className="text-fg-2">{t('landing.hero.title2')}</span>
          </h1>
          <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-fg-2">{t('landing.hero.sub')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/workspace"
              data-testid="hero-launch"
              className="flex items-center gap-2 rounded-md bg-accent px-4 py-2.5 text-[14px] font-medium text-bg transition-opacity hover:opacity-90"
            >
              {t('landing.hero.launch')}
              <ArrowRight size={15} aria-hidden />
            </Link>
            <Link
              to="/workspace?case=JV-DEMO-001"
              data-testid="hero-demo"
              className="rounded-md border border-line px-4 py-2.5 text-[14px] font-medium text-fg transition-colors hover:border-fg-3"
            >
              {t('landing.hero.demo')}
            </Link>
            <Link
              to="/xray"
              data-testid="hero-xray"
              className="flex items-center gap-2 rounded-md border border-line px-4 py-2.5 text-[14px] font-medium text-fg transition-colors hover:border-fg-3"
            >
              <ScanLine size={15} className="text-accent" aria-hidden />
              {t('landing.hero.xray')}
            </Link>
          </div>
          <p className="mt-6 text-[12px] text-warn/90">{t('common.disclaimer')}</p>
        </div>
        <figure className="m-0">
          <div className="relative h-[340px] overflow-hidden rounded-lg border border-line bg-bg-2 sm:h-[440px]">
            <Suspense fallback={<div className="h-full w-full animate-pulse bg-bg-2" />}>
              <JawScene variant="hero" showSyntheticLabel={false} className="h-full w-full" />
            </Suspense>
          </div>
          <figcaption className="mt-2 flex items-center justify-between gap-3 text-[11.5px] text-fg-3">
            <span>{t('common.syntheticLabel')}</span>
            <span className="hidden sm:inline">{t('landing.hero.dragHint')}</span>
          </figcaption>
        </figure>
      </section>

      <XraySection />

      {/* how it works */}
      <Section id="product">
        <SectionHead index="02" title={t('landing.how.title')} lead={t('landing.how.lead')} />
        <ol className="mt-10 grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-3">
          {(['import', 'explore', 'explain'] as const).map((k, i) => (
            <li key={k} className="bg-bg p-5">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[12px] text-accent">{String(i + 1).padStart(2, '0')}</span>
                <span className="h-px flex-1 bg-line" aria-hidden />
              </div>
              <h3 className="mt-4 text-[16px] font-semibold">{t(`landing.how.steps.${k}.title`)}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-fg-2">{t(`landing.how.steps.${k}.desc`)}</p>
              <p className="mt-3 font-mono text-[11.5px] text-fg-3">{t(`landing.how.steps.${k}.meta`)}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* interactive anatomy */}
      <Section alt>
        <div className="grid gap-12 lg:grid-cols-2">
          <SectionHead index="03" title={t('landing.anatomy.title')} lead={t('landing.anatomy.lead')} />
          <div>
            <ul className="divide-y divide-line border-y border-line text-[14px]">
              {(['rotate', 'select', 'isolate', 'opacity', 'chart'] as const).map((k) => (
                <li key={k} className="flex gap-4 py-2.5">
                  <span className="w-32 shrink-0 text-fg">{t(`landing.anatomy.items.${k}.k`)}</span>
                  <span className="text-fg-2">{t(`landing.anatomy.items.${k}.v`)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6">
              <div className="mb-2 text-[11px] tracking-wide text-fg-3 uppercase">{t('landing.anatomy.fdi')}</div>
              <FdiStrip />
            </div>
          </div>
        </div>
      </Section>

      {/* AI */}
      <Section>
        <div className="flex flex-wrap items-start justify-between gap-6">
          <SectionHead index="04" title={t('landing.ai.title')} lead={t('landing.ai.lead')} />
          <Tag tone="warn">{t('landing.ai.badge')}</Tag>
        </div>
        <div className="mt-10 overflow-x-auto">
          <ol className="flex min-w-[720px] items-stretch text-[13px]">
            {(['volume', 'segment', 'identify', 'surface', 'review'] as const).map((k, i, arr) => (
              <li key={k} className="flex flex-1 items-center">
                <div className="flex-1 rounded-md border border-line bg-bg-2 px-3 py-3">
                  <div className="text-fg">{t(`landing.ai.pipeline.${k}`)}</div>
                  <div className="mt-1">
                    <Tag tone={k === 'review' ? 'accent' : 'muted'}>{t(`landing.ai.status.${k}`)}</Tag>
                  </div>
                </div>
                {i < arr.length - 1 && <ArrowRight size={14} className="mx-1.5 shrink-0 text-fg-3" aria-hidden />}
              </li>
            ))}
          </ol>
        </div>
        <p className="mt-6 max-w-3xl text-[13px] leading-relaxed text-fg-2">{t('landing.ai.note')}</p>
      </Section>

      {/* privacy */}
      <Section alt>
        <div className="grid gap-12 lg:grid-cols-2">
          <SectionHead index="05" title={t('landing.privacy.title')} lead={t('landing.privacy.lead')} />
          <ul className="divide-y divide-line border-y border-line">
            {(['local', 'uploads', 'analytics', 'accounts', 'storage'] as const).map((k) => (
              <li key={k} className="flex items-start gap-3 py-3">
                <Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />
                <div>
                  <div className="text-[14px] text-fg">{t(`landing.privacy.items.${k}.title`)}</div>
                  <div className="text-[13px] text-fg-2">{t(`landing.privacy.items.${k}.desc`)}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* doctors & patients */}
      <Section>
        <SectionHead index="06" title={t('landing.audience.title')} />
        <div className="mt-10 grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-2">
          {(['doctors', 'patients'] as const).map((a) => (
            <div key={a} id={a} className="scroll-mt-20 bg-bg p-6">
              <h3 className="text-[17px] font-semibold">{t(`landing.audience.${a}.title`)}</h3>
              <p className="mt-1.5 text-[14px] text-fg-2">{t(`landing.audience.${a}.lead`)}</p>
              <ul className="mt-4 space-y-2 text-[14px]">
                {(['a', 'b', 'c'] as const).map((p) => (
                  <li key={p} className="flex gap-2.5 text-fg-2">
                    <Minus size={14} className="mt-1 shrink-0 text-accent" aria-hidden />
                    {t(`landing.audience.${a}.items.${p}`)}
                  </li>
                ))}
              </ul>
              <Link
                to={a === 'doctors' ? '/workspace' : '/patient'}
                className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-accent hover:underline"
              >
                {t(`landing.audience.${a}.cta`)}
                <ArrowRight size={13} aria-hidden />
              </Link>
            </div>
          ))}
        </div>
      </Section>

      {/* research & technology */}
      <Section id="technology" alt>
        <SectionHead index="07" title={t('landing.tech.title')} lead={t('landing.tech.lead')} />
        <div className="mt-10 grid gap-12 lg:grid-cols-2">
          <div>
            <h3 className="mb-3 text-[12px] font-semibold tracking-wide text-fg-2 uppercase">{t('landing.tech.stackTitle')}</h3>
            <dl className="divide-y divide-line border-y border-line text-[13.5px]">
              {STACK.map((k) => (
                <div key={k} className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="text-fg-2">{t(`landing.tech.stack.${k}.k`)}</dt>
                  <dd className="flex items-center gap-2 text-right text-fg">
                    {t(`landing.tech.stack.${k}.v`)}
                    {(k === 'dicom' || k === 'ai') && <Tag>{t('landing.tech.planned')}</Tag>}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h3 className="mb-3 text-[12px] font-semibold tracking-wide text-fg-2 uppercase">{t('landing.tech.roadmapTitle')}</h3>
            <ol className="relative border-l border-line pl-5">
              {ROADMAP.map((k, i) => (
                <li key={k} className="relative pb-4 last:pb-0">
                  <span
                    className={`absolute top-1.5 -left-[24.5px] h-2 w-2 rounded-full ${i <= 1 ? 'bg-accent' : 'border border-fg-3 bg-bg-2'}`}
                    aria-hidden
                  />
                  <div className="flex items-baseline gap-3">
                    <span className={`font-mono text-[12px] ${i <= 1 ? 'text-accent' : 'text-fg-3'}`}>{t(`landing.tech.roadmap.${k}.v`)}</span>
                    <span className="text-[14px] text-fg">{t(`landing.tech.roadmap.${k}.title`)}</span>
                  </div>
                  <p className="text-[13px] text-fg-2">{t(`landing.tech.roadmap.${k}.desc`)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Section>

      {/* footer */}
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-[12.5px] text-fg-2 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="text-fg-3">·</span>
            <span>
              {t('common.team')} · {t('landing.footer.country')}
            </span>
          </div>
          <p className="text-warn/90">{t('common.disclaimer')}</p>
          <span className="font-mono text-fg-3">{t('common.version')}</span>
        </div>
      </footer>
    </div>
  );
}
