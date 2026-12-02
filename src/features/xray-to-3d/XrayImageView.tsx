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
  present: 'border-fg/35 bg-transparent hover:bg-fg/10',
  missing: 'border-error/80 bg-error/30 hover:bg-error/40',
  implant: 'border-accent-2 bg-accent-2/30 hover:bg-accent-2/40',
  crown: 'border-warn bg-warn/25 hover:bg-warn/35',
};

export const STATUS_DOT: Record<ToothStatus, string> = {
  present: 'border border-fg/50 bg-transparent',
  missing: 'bg-error',
  implant: 'bg-accent-2',
  crown: 'bg-warn',
};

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
        className="relative select-none"
        style={{ width: size.w, height: size.h }}
        onPointerMove={onMove}
        onPointerUp={() => setDrag(null)}
        onPointerCancel={() => setDrag(null)}
      >
        <img src={url} alt={t('xray.image.alt')} draggable={false} className="absolute inset-0 h-full w-full" />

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
                className={`absolute flex border p-0 transition-colors ${STATUS_CELL[tooth.status]} ${
                  upper ? 'items-start' : 'items-end'
                } justify-center ${isSel ? 'z-10 outline-2 outline-accent' : ''}`}
                style={{ left: pct(c.x), top: pct(c.y), width: pct(c.w), height: pct(c.h) }}
              >
                <span className="m-0.5 rounded-[2px] bg-bg/75 px-0.5 font-mono text-[10px] leading-tight text-fg tabular-nums">
                  {fdi}
                  {tooth.origin === 'model' && <span className="ml-0.5 text-accent-2">•</span>}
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
              <span className="absolute top-1 left-2 rounded-sm bg-bg/85 px-1 text-[10.5px] whitespace-nowrap text-accent">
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
                g === 'occlusalY' ? (guideActive ? 'bg-warn' : 'bg-warn/50') : guideActive ? 'bg-accent' : 'bg-accent/40'
              }`}
            />
            {guideActive && (
              <span
                className={`absolute -top-[18px] right-0 rounded-sm bg-bg/85 px-1 text-[10.5px] whitespace-nowrap ${
                  g === 'occlusalY' ? 'text-warn' : 'text-accent'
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
