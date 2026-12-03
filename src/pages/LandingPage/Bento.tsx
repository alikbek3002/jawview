import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { CloudOff, Gauge, Languages, Lock, MonitorPlay, Smile, Grid3x3 } from 'lucide-react';
import { FDI_LOWER, FDI_UPPER } from '@/data/demoAnatomy';
import { Reveal, spotlight } from '@/components/motion';

const ICON = { size: 18, strokeWidth: 1.75 } as const;
const SAMPLE_STATUS: Record<number, string> = { 16: 'crown', 25: 'missing', 46: 'implant', 47: 'missing' };

function Card({ i, className = '', icon, title, body, children }: { i: number; className?: string; icon: ReactNode; title: string; body: string; children?: ReactNode }) {
  return (
    <Reveal i={i} className={className}>
      <div className="card card-interactive flex h-full flex-col overflow-hidden p-6 max-sm:p-5" onPointerMove={spotlight}>
      <div className="relative z-[1] flex-1">{children}</div>
      <div className="relative z-[1] mt-6">
        <div className="flex items-center gap-2.5 text-fg">
          <span className="flex h-8 w-8 items-center justify-center rounded-[9px] border border-line-strong bg-white/[0.04] text-accent shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            {icon}
          </span>
          <h3 className="text-[16px] font-semibold">{title}</h3>
        </div>
        <p className="mt-2 text-[14px] leading-relaxed text-fg-2">{body}</p>
      </div>
      </div>
    </Reveal>
  );
}

function PrivacyVisual() {
  const { t } = useTranslation();
  return (
    <div className="relative flex h-full min-h-[220px] items-center justify-center">
      <div className="lp-radar absolute inset-0" aria-hidden>
        <span />
        <span />
        <span />
      </div>
      <div className="relative text-center">
        <div className="text-accent-gradient text-[96px] leading-none font-semibold tracking-[-0.05em] tabular max-sm:text-[76px]">0</div>
        <div className="mt-2 text-[13px] text-fg-2">{t('showcase.features.privacy.sent')}</div>
        <div className="mt-5 flex items-center justify-center gap-2 text-fg-3" aria-hidden>
          <Lock size={15} strokeWidth={1.75} />
          <CloudOff size={15} strokeWidth={1.75} />
        </div>
      </div>
    </div>
  );
}

function ChartVisual() {
  return (
    <div className="flex h-full flex-col justify-center gap-1.5 py-2" aria-hidden>
      {[FDI_UPPER, FDI_LOWER].map((row, r) => (
        <div key={r} className="grid grid-cols-16 gap-[3px]">
          {row.map((fdi, i) => {
            const st = SAMPLE_STATUS[fdi];
            return (
              <span
                key={fdi}
                className="relative flex h-7 items-center justify-center overflow-hidden rounded-[4px] border text-[10.5px] tabular text-fg-3 max-sm:h-6"
                style={{
                  borderColor: st ? `var(--jv-${st})` : 'rgba(255,255,255,0.09)',
                  background: st ? `color-mix(in srgb, var(--jv-${st}) 18%, transparent)` : 'rgba(255,255,255,0.025)',
                  color: st ? 'var(--jv-fg)' : undefined,
                }}
              >
                <span className="lp-cellwave absolute inset-0 bg-accent/25" style={{ animationDelay: `${(r * 16 + i) * 70}ms` }} />
                <span className="relative max-sm:hidden">{fdi}</span>
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function PatientVisual() {
  return (
    <div className="relative flex h-full min-h-[120px] items-center justify-center" aria-hidden>
      <div className="glass relative w-[78%] rounded-[14px] p-3.5">
        <div className="h-2.5 w-1/2 rounded-full bg-white/40" />
        <div className="mt-2.5 h-2 w-full rounded-full bg-white/12" />
        <div className="mt-1.5 h-2 w-4/5 rounded-full bg-white/12" />
      </div>
      <span className="lp-tap absolute right-[18%] bottom-[14%] h-8 w-8 rounded-full border border-accent/70 bg-accent/15" />
    </div>
  );
}

function PresentVisual() {
  return (
    <div className="flex h-full min-h-[120px] items-center justify-center" aria-hidden>
      <div className="relative flex aspect-video w-[76%] items-center justify-center rounded-[10px] border border-line-strong bg-black/40">
        <div className="lp-orbit absolute h-[64%] w-[38%]">
          <span className="absolute top-0 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-accent-2 shadow-[0_0_12px_rgba(124,224,255,0.9)]" />
        </div>
        <Smile size={26} strokeWidth={1.5} className="text-fg-2" />
      </div>
    </div>
  );
}

function LanguagesVisual() {
  return (
    <div className="flex h-full min-h-[120px] items-center justify-center" aria-hidden>
      <div className="h-[56px] overflow-hidden text-[44px] leading-[56px] font-semibold tracking-[-0.04em]">
        <div className="lp-slot">
          <div className="text-gradient">Тиш</div>
          <div className="text-gradient">Зуб</div>
          <div className="text-gradient">Tooth</div>
        </div>
      </div>
    </div>
  );
}

function LiteVisual() {
  const { t } = useTranslation();
  const tiers = t('showcase.features.lite.tiers').split(' · ');
  return (
    <div className="flex h-full min-h-[120px] flex-col justify-center gap-3" aria-hidden>
      <div className="relative grid grid-cols-3 rounded-[10px] border border-line bg-black/30 p-1">
        <span className="lp-tier absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-[7px] bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]" />
        {tiers.map((x) => (
          <span key={x} className="relative py-1.5 text-center text-[12px] text-fg-2">
            {x}
          </span>
        ))}
      </div>
      <div className="flex items-end gap-1.5">
        {[0.35, 0.55, 0.8, 0.6, 0.9, 0.7, 1, 0.75, 0.95].map((h, i) => (
          <span key={i} className="flex-1 rounded-[3px] bg-gradient-to-t from-accent-strong/30 to-accent/70" style={{ height: `${h * 34}px` }} />
        ))}
      </div>
    </div>
  );
}

export function Bento() {
  const { t } = useTranslation();
  return (
    <section id="privacy" className="relative scroll-mt-20">
      <div className="mx-auto max-w-6xl px-6 py-28 max-sm:px-4 max-sm:py-20">
        <Reveal className="max-w-2xl">
          <span className="eyebrow">{t('showcase.features.eyebrow')}</span>
          <h2 className="text-gradient mt-5 text-[44px] leading-[1.05] font-semibold tracking-[-0.035em] max-sm:text-[30px]">{t('showcase.features.title')}</h2>
          <p className="mt-4 text-[17px] leading-relaxed text-fg-2 max-sm:text-[15px]">{t('showcase.features.lead')}</p>
        </Reveal>
        <div className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-3 max-sm:mt-10">
          <Card
            i={0}
            className="lg:row-span-2"
            icon={<Lock {...ICON} />}
            title={t('showcase.features.privacy.title')}
            body={t('showcase.features.privacy.body')}
          >
            <PrivacyVisual />
          </Card>
          <Card i={1} className="lg:col-span-2" icon={<Grid3x3 {...ICON} />} title={t('showcase.features.chart.title')} body={t('showcase.features.chart.body')}>
            <ChartVisual />
          </Card>
          <Card i={2} icon={<Smile {...ICON} />} title={t('showcase.features.patient.title')} body={t('showcase.features.patient.body')}>
            <PatientVisual />
          </Card>
          <Card i={3} icon={<MonitorPlay {...ICON} />} title={t('showcase.features.present.title')} body={t('showcase.features.present.body')}>
            <PresentVisual />
          </Card>
          <Card i={4} className="lg:col-span-1" icon={<Languages {...ICON} />} title={t('showcase.features.languages.title')} body={t('showcase.features.languages.body')}>
            <LanguagesVisual />
          </Card>
          <Card i={5} className="lg:col-span-2" icon={<Gauge {...ICON} />} title={t('showcase.features.lite.title')} body={t('showcase.features.lite.body')}>
            <LiteVisual />
          </Card>
        </div>
      </div>
    </section>
  );
}
