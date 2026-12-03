import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { PanoramicCalibration, ToothStatus } from '@/types/xray';
import { FDI_LOWER, FDI_UPPER } from '@/data/demoAnatomy';
import { toothCell } from '@/engines/xray/calibration';
import { useCaseStore } from '@/stores/caseStore';
import { useViewerStore } from '@/stores/viewerStore';
import { focusTargetFor } from './estimateCase';
import { useXrayEditor } from './xrayEditorStore';

type Guide = keyof PanoramicCalibration;
const V_GUIDES: Guide[] = ['left', 'right'];
const H_GUIDES: Guide[] = ['upperApexY', 'occlusalY', 'lowerApexY'];

export const STATUS_CELL: Record<ToothStatus, string> = {
  present: 'border-white/25 bg-transparent hover:bg-white/10',
  missing: 'border-missing border-dashed bg-missing/30 hover:bg-missing/40',
  implant: 'border-implant bg-implant/30 hover:bg-implant/40',
  crown: 'border-crown bg-crown/25 hover:bg-crown/35',
};

export { STATUS_SWATCH as STATUS_DOT } from './StatusLegend';

/** Fits an image of aspect `ratio` inside the parent (object-fit: contain). */
function useContainSize(ratio: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const W = el.clientWidth;
      const H = el.clientHeight;
      const w = Math.min(W, H * ratio);
      setSize({ w: Math.floor(w), h: Math.floor(w / ratio) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ratio]);
  return { ref, size };
}

export function XrayImageView({
  url,
  width,
  height,
  mode,
}: {
  url: string;
  width: number;
  height: number;
  mode: 'calibrate' | 'annotate' | 'view';
}) {
  const { t } = useTranslation();
  const calib = useXrayEditor((s) => s.calib);
  const params = useXrayEditor((s) => s.params);
  const selected = useXrayEditor((s) => s.selectedFdi);
  const setCalib = useXrayEditor((s) => s.setCalib);
  const clickTooth = useXrayEditor((s) => s.clickTooth);
  const { ref, size } = useContainSize(width / height);
  const boxRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Guide | null>(null);

  const onMove = (e: ReactPointerEvent) => {
    if (!drag || !boxRef.current) return;
    const r = boxRef.current.getBoundingClientRect();
    const v = V_GUIDES.includes(drag) ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height;
    setCalib({ [drag]: v });
  };
  const startDrag = (g: Guide) => (e: ReactPointerEvent) => {
    if (mode !== 'calibrate') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag(g);
  };

  const pct = (v: number) => `${v * 100}%`;
  const guideActive = mode === 'calibrate';

  return (
    <div ref={ref} className="relative flex h-full w-full items-center justify-center" data-testid="xray-image-view">
      <div
        ref={boxRef}
        className="relative select-none shadow-[0_24px_70px_-24px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.06)]"
        style={{ width: size.w, height: size.h }}
        onPointerMove={onMove}
        onPointerUp={() => setDrag(null)}
        onPointerCancel={() => setDrag(null)}
      >
        <img src={url} alt={t('xray.image.alt')} draggable={false} className="jv-img-in absolute inset-0 h-full w-full" />
        {/* first look at a freshly loaded image: one sweep of light (decorative, skipped with reduced motion) */}
        {mode === 'calibrate' && (
          <span className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            <span key={url} className="jv-scan" />
          </span>
        )}

        {/* Tooth grid */}
        {mode !== 'calibrate' &&
          [...FDI_UPPER, ...FDI_LOWER].map((fdi) => {
            const c = toothCell(calib, fdi);
            const tooth = params.teeth[fdi];
            if (!c || !tooth) return null;
            const upper = FDI_UPPER.includes(fdi);
            const isSel = selected === fdi;
            return (
              <button
                key={fdi}
                type="button"
                data-testid={`xray-tooth-${fdi}`}
                data-status={tooth.status}
                data-origin={tooth.origin}

                aria-label={t('xray.annotate.toothAria', { fdi, status: t(`xray.status.${tooth.status}`) })}
                title={`${fdi} · ${t(`xray.status.${tooth.status}`)}`}
                onClick={() => {
                  if (mode !== 'view') return clickTooth(fdi);
                  // read-only view (workspace): a click only selects the tooth, in 3D as well
                  useXrayEditor.getState().select(fdi);
                  const id = `tooth-${fdi}`;
                  const cs = useCaseStore.getState();
                  const exists = cs.currentCase?.anatomyObjects.some((o) => o.id === id);
                  cs.select(exists ? id : null);
                  const target = focusTargetFor(fdi);
                  if (target) useViewerStore.getState().requestFocus(target);
                }}
                className={`absolute flex border p-0 transition-[background-color,border-color,transform] duration-150 ease-out active:scale-[0.94] ${STATUS_CELL[tooth.status]} ${
                  upper ? 'items-start' : 'items-end'
                } justify-center ${isSel ? 'z-10 outline-2 outline-offset-1 outline-accent' : ''}`}
                style={{ left: pct(c.x), top: pct(c.y), width: pct(c.w), height: pct(c.h) }}
              >
                <span className="m-0.5 rounded-[3px] bg-black/75 px-0.5 text-[11px] leading-tight font-medium text-white tabular-nums">
                  {fdi}
                  {tooth.origin === 'model' && <span className="ml-0.5 text-accent">•</span>}
                </span>
              </button>
            );
          })}

        {/* Guides */}
        {V_GUIDES.map((g) => (
          <div
            key={g}
            data-testid={`xray-guide-${g}`}
            onPointerDown={startDrag(g)}
            className={`absolute top-0 bottom-0 -ml-[5px] w-[11px] ${guideActive ? 'z-20 cursor-ew-resize' : 'pointer-events-none'}`}
            style={{ left: pct(calib[g]) }}
          >
            <div className={`mx-auto h-full w-px ${guideActive ? 'bg-accent' : 'bg-accent/40'}`} />
            {guideActive && (
              <span className="absolute top-1 left-2 rounded-sm bg-black/80 px-1.5 py-0.5 text-[12px] whitespace-nowrap text-white">
                {t(`xray.calibrate.guides.${g}`)}
              </span>
            )}
          </div>
        ))}
        {H_GUIDES.map((g) => (
          <div
            key={g}
            data-testid={`xray-guide-${g}`}
            onPointerDown={startDrag(g)}
            className={`absolute -mt-[5px] h-[11px] ${guideActive ? 'z-20 cursor-ns-resize' : 'pointer-events-none'}`}
            style={{ top: pct(calib[g]), left: pct(calib.left), width: pct(calib.right - calib.left) }}
          >
            <div
              className={`mt-[5px] h-px w-full ${
                g === 'occlusalY' ? (guideActive ? 'bg-white' : 'bg-white/40') : guideActive ? 'bg-accent' : 'bg-accent/40'
              }`}
            />
            {guideActive && (
              <span
                className={`absolute -top-[22px] right-0 rounded-sm bg-black/80 px-1.5 py-0.5 text-[12px] whitespace-nowrap ${
                  'text-white'
                }`}
              >
                {t(`xray.calibrate.guides.${g}`)}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
