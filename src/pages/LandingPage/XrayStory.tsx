import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Info } from 'lucide-react';
import { FDI_LOWER, FDI_UPPER } from '@/data/demoAnatomy';
import { toothCell } from '@/engines/xray/calibration';
import { archLayout } from '@/engines/geometry/syntheticJaw';
import { generateSyntheticPanoramic, SAMPLE_CALIBRATION, sampleEstimate } from '@/engines/xray/syntheticPanoramic';
import { useScrollProgress } from '@/components/motion';

const STEPS = ['load', 'calibrate', 'annotate', 'generate'] as const;
const STEP_AT = [0, 0.2, 0.4, 0.62];

/** Where every tooth sits on the panoramic (cell centre) and on the template arch, in % of the stage. */
function useTeeth() {
  return useMemo(() => {
    const est = sampleEstimate();
    const out: Array<{ fdi: number; status: string; cell: { x: number; y: number; w: number; h: number }; cx: number; cy: number; ax: number; ay: number; d: number }> = [];
    for (const [row, arch] of [
      [FDI_UPPER, 'upper'],
      [FDI_LOWER, 'lower'],
    ] as const) {
      const slots = archLayout(arch, est);
      const xs = slots.map((s) => s.x);
      const zs = slots.map((s) => s.z);
      const xMin = Math.min(...xs);
      const xMax = Math.max(...xs);
      const zMin = Math.min(...zs);
      const zMax = Math.max(...zs);
      row.forEach((fdi, i) => {
        const cell = toothCell(SAMPLE_CALIBRATION, fdi);
        const slot = slots.find((s) => s.fdi === fdi);
        if (!cell || !slot) return;
        // arch seen from above: upper arch in the top half opening down, lower arch mirrored below
        const nx = (slot.x - xMin) / Math.max(1, xMax - xMin); // 0…1 across
        const nz = (slot.z - zMin) / Math.max(1, zMax - zMin); // 0 = back, 1 = front
        const ax = 50 + (nx - 0.5) * 34;
        const ay = arch === 'upper' ? 8 + (1 - nz) * 36 : 56 + nz * 36;
        out.push({
          fdi,
          status: est.teeth[fdi]?.status ?? 'present',
          cell,
          cx: (cell.x + cell.w / 2) * 100,
          cy: (cell.y + cell.h * (arch === 'upper' ? 0.82 : 0.18)) * 100,
          ax,
          ay,
          d: (Math.abs(i - 7.5) / 8) * 0.5,
        });
      });
    }
    return out;
  }, []);
}

/**
 * "One panoramic, four steps, a 3D model" — a sticky stage driven by scroll: the synthetic
 * sample appears and is scanned, guide lines are drawn, teeth are marked, the panoramic
 * folds back into the template arch and the estimated 3D (pre-rendered from the same
 * sample) takes its place, with the honesty label. One CSS variable (--p) drives it all.
 */
export function XrayStory() {
  const { t } = useTranslation();
  const [url, setUrl] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [resultOk, setResultOk] = useState(true);
  const teeth = useTeeth();
  const ref = useScrollProgress<HTMLElement>((p) => {
    let s = 0;
    for (let i = 0; i < STEP_AT.length; i++) if (p >= STEP_AT[i]) s = i;
    setStep((prev) => (prev === s ? prev : s));
  });

  useEffect(() => {
    let alive = true;
    let made: string | null = null;
    generateSyntheticPanoramic()
      .then((f) => {
        if (!alive) return;
        made = URL.createObjectURL(f);
        setUrl(made);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, []);

  return (
    <section id="how" ref={ref} className="lp-story relative h-[420vh] scroll-mt-0 max-md:h-[380vh]" data-testid="landing-story">
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-6 max-md:gap-5 max-md:px-4 md:grid-cols-[0.82fr_1.18fr]">
          {/* steps */}
          <div className="max-md:order-2">
            <span className="eyebrow">
              <span className="jv-live-dot" aria-hidden />
              {t('showcase.story.eyebrow')}
            </span>
            <h2 className="text-gradient mt-5 text-[40px] leading-[1.06] font-semibold tracking-[-0.035em] max-lg:text-[34px] max-md:mt-3 max-md:text-[24px]">
              {t('showcase.story.title')}
            </h2>
            <ol className="relative mt-9 space-y-6 pl-6 max-md:mt-4 max-md:space-y-0 max-md:pl-0">
              <span className="absolute top-1 bottom-1 left-0 w-px bg-line-strong max-md:hidden" aria-hidden />
              <span className="lp-progress absolute top-1 bottom-1 left-0 w-px bg-gradient-to-b from-accent-2 to-accent-strong max-md:hidden" aria-hidden />
              {STEPS.map((k, i) => (
                <li key={k} className={`lp-step ${i !== step ? 'max-md:hidden' : ''}`} data-active={i === step}>
                  <div className="flex items-baseline gap-3">
                    <span className={`tabular text-[13px] font-semibold ${i === step ? 'text-accent' : 'text-fg-3'}`}>0{i + 1}</span>
                    <h3 className="text-[17px] font-semibold text-fg max-md:text-[16px]">{t(`landing.xray.steps.${k}.title`)}</h3>
                  </div>
                  <p className="mt-1.5 max-w-md pl-8 max-md:pl-0 text-[14.5px] leading-relaxed text-fg-2 max-md:text-[14px]">{t(`landing.xray.steps.${k}.desc`)}</p>
                </li>
              ))}
            </ol>
            <div className="mt-4 h-0.5 overflow-hidden rounded-full bg-line-strong md:hidden" aria-hidden>
              <div className="lp-progress-x h-full bg-gradient-to-r from-accent-2 to-accent-strong" />
            </div>
          </div>

          {/* stage */}
          <figure className="m-0 max-md:order-1">
            <div className="lp-stage">
              {url && <img src={url} alt={t('showcase.story.stageAlt')} className="lp-xray" draggable={false} />}
              <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[14px]">
                <div className="lp-scan" />
              </div>
              {/* guides: arch ends, occlusal plane, apex levels */}
              <div className="lp-guide lp-guide-v" style={{ left: `${SAMPLE_CALIBRATION.left * 100}%` }} />
              <div className="lp-guide lp-guide-v" style={{ left: `${SAMPLE_CALIBRATION.right * 100}%` }} />
              <div className="lp-guide lp-guide-h" style={{ top: `${SAMPLE_CALIBRATION.occlusalY * 100}%` }} />
              <div className="lp-guide lp-guide-h lp-guide-dashed" style={{ top: `${SAMPLE_CALIBRATION.upperApexY * 100}%` }} />
              <div className="lp-guide lp-guide-h lp-guide-dashed" style={{ top: `${SAMPLE_CALIBRATION.lowerApexY * 100}%` }} />
              {/* marked teeth */}
              {teeth.map((tt) => (
                <div
                  key={`c${tt.fdi}`}
                  className="lp-cell"
                  data-status={tt.status}
                  style={
                    {
                      left: `${tt.cell.x * 100}%`,
                      top: `${tt.cell.y * 100}%`,
                      width: `${tt.cell.w * 100}%`,
                      height: `${tt.cell.h * 100}%`,
                      '--d': tt.d,
                    } as CSSProperties
                  }
                />
              ))}
              {/* fold: each tooth to its place on the template arch */}
              {teeth.map((tt) => (
                <span
                  key={`d${tt.fdi}`}
                  className="lp-dot"
                  data-status={tt.status}
                  style={{ '--cx': tt.cx, '--cy': tt.cy, '--ax': tt.ax, '--ay': tt.ay } as CSSProperties}
                />
              ))}
              {resultOk && (
                <div className="lp-result">
                  <img src="/landing/estimate-3d.webp" alt={t('showcase.story.resultAlt')} onError={() => setResultOk(false)} draggable={false} />
                </div>
              )}
              <div className="lp-result-label glass absolute inset-x-0 -bottom-3 mx-auto flex w-fit max-w-[calc(100%-1rem)] items-center gap-2 rounded-[12px] px-3 py-1.5 text-center text-[12.5px] leading-tight text-fg">
                <Info size={14} className="shrink-0 text-fg-3" aria-hidden />
                {t('viewer.estimatedLabel')}
              </div>
            </div>
            <figcaption className="mt-7 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[12px] text-fg-3 max-md:mt-6">
              <span>{t('showcase.story.stageCaption')}</span>
              <span className="flex items-center gap-3">
                {(['missing', 'implant', 'crown'] as const).map((s) => (
                  <span key={s} className="flex items-center gap-1.5">
                    <i className="h-2 w-2 rounded-[3px]" style={{ background: `var(--jv-${s})` }} aria-hidden />
                    {t(`showcase.story.legend.${s}`)}
                  </span>
                ))}
              </span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
