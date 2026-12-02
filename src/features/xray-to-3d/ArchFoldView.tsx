import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ToothStatus } from '@/types/xray';
import { FDI_LOWER, FDI_UPPER } from '@/data/demoAnatomy';
import { toothCell } from '@/engines/xray/calibration';
import { archLayout } from '@/engines/geometry/syntheticJaw';
import { useXrayEditor } from './xrayEditorStore';

/**
 * "The panoramic folds back into an arch": each column of the X-ray is linked to the
 * place of its tooth on the TEMPLATE arch (personalised only by the arch sliders).
 * Explains the method in one picture and shows honestly that the arch is a template.
 */

const STROKE: Record<ToothStatus, string> = {
  present: 'rgba(67,217,186,0.32)',
  missing: 'var(--jv-error)',
  implant: 'var(--jv-accent-2)',
  crown: 'var(--jv-warn)',
};
const FILL: Record<ToothStatus, string> = {
  present: '#e9e3d8',
  missing: 'transparent',
  implant: 'var(--jv-accent-2)',
  crown: 'var(--jv-warn)',
};

function useSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, size };
}

export function ArchFoldView({ url, width, height }: { url: string; width: number; height: number }) {
  const { t } = useTranslation();
  const calib = useXrayEditor((s) => s.calib);
  const params = useXrayEditor((s) => s.params);
  const selected = useXrayEditor((s) => s.selectedFdi);
  const select = useXrayEditor((s) => s.select);
  const [arch, setArch] = useState<'lower' | 'upper'>('lower');
  const { ref, size } = useSize();

  const layout = useMemo(() => archLayout(arch, params), [arch, params]);

  const W = size.w;
  const H = size.h;
  const ratio = width / height;
  let imgH = H * 0.48;
  let imgW = imgH * ratio;
  if (imgW > W * 0.94) {
    imgW = W * 0.94;
    imgH = imgW / ratio;
  }
  const imgX = (W - imgW) / 2;
  const imgY = 6;
  const top = imgY + imgH + 36;
  const bottom = H - 10;

  const xs = layout.map((s) => s.x);
  const zs = layout.map((s) => s.z);
  const pad = 8;
  const xMin = Math.min(...xs) - pad;
  const xMax = Math.max(...xs) + pad;
  const zMin = Math.min(...zs) - pad;
  const zMax = Math.max(...zs) + pad;
  const scale = Math.max(0.1, Math.min((bottom - top) / (zMax - zMin), (W * 0.42) / (xMax - xMin)));
  const cx = W / 2 - ((xMin + xMax) / 2) * scale;
  const sx = (x: number) => cx + x * scale;
  const sy = (z: number) => top + (z - zMin) * scale;

  const row = arch === 'upper' ? FDI_UPPER : FDI_LOWER;
  const order = [...layout].sort((a, b) => row.indexOf(a.fdi) - row.indexOf(b.fdi));
  const archPath = order.map((s, i) => `${i ? 'L' : 'M'}${sx(s.x).toFixed(1)} ${sy(s.z).toFixed(1)}`).join(' ');
  const sel = selected !== null ? params.teeth[selected] : null;

  return (
    <div ref={ref} className="relative h-full w-full overflow-hidden" data-testid="xray-fold-view">
      {W > 0 && H > 0 && (
        <svg width={W} height={H} className="absolute inset-0 select-none" role="img" aria-label={t('xray.fold.aria')}>
          <image href={url} x={imgX} y={imgY} width={imgW} height={imgH} preserveAspectRatio="none" />
          {/* cells of both rows; the active row is emphasised */}
          {[...FDI_UPPER, ...FDI_LOWER].map((fdi) => {
            const c = toothCell(calib, fdi);
            const st = params.teeth[fdi]?.status ?? 'present';
            if (!c) return null;
            const inRow = row.includes(fdi);
            return (
              <rect
                key={fdi}
                x={imgX + c.x * imgW}
                y={imgY + c.y * imgH}
                width={c.w * imgW}
                height={c.h * imgH}
                fill={st === 'present' ? 'transparent' : STROKE[st]}
                fillOpacity={inRow ? 0.28 : 0.12}
                stroke={selected === fdi ? 'var(--jv-accent)' : st === 'present' ? 'rgba(234,241,247,0.18)' : STROKE[st]}
                strokeWidth={selected === fdi ? 2 : 1}
                strokeOpacity={inRow ? 1 : 0.4}
                onClick={() => select(fdi)}
                className="cursor-pointer"
              />
            );
          })}
          {/* bone of the template arch */}
          <path d={archPath} fill="none" stroke="#1d2a36" strokeWidth={13 * scale} strokeLinecap="round" strokeLinejoin="round" />
          {/* lines: image column → place on the arch */}
          {order.map((s) => {
            const c = toothCell(calib, s.fdi);
            if (!c) return null;
            const st = params.teeth[s.fdi]?.status ?? 'present';
            const ax = imgX + (c.x + c.w / 2) * imgW;
            const ay = imgY + (c.y + c.h) * imgH;
            const tx = sx(s.x);
            const ty = sy(s.z);
            const my = (ay + ty) / 2;
            const strong = st !== 'present' || selected === s.fdi;
            return (
              <path
                key={`l${s.fdi}`}
                d={`M${ax} ${ay} C${ax} ${my} ${tx} ${my} ${tx} ${ty}`}
                fill="none"
                stroke={selected === s.fdi ? 'var(--jv-accent)' : STROKE[st]}
                strokeWidth={strong ? 1.8 : 1}
                data-testid={`xray-fold-line-${s.fdi}`}
              />
            );
          })}
          {/* teeth on the arch */}
          {order.map((s) => {
            const st = params.teeth[s.fdi]?.status ?? 'present';
            const w = s.width * scale * 0.92;
            const d = s.depth * scale * 0.92;
            const isSel = selected === s.fdi;
            return (
              <g
                key={`t${s.fdi}`}
                transform={`translate(${sx(s.x)} ${sy(s.z)}) rotate(${(-s.angle * 180) / Math.PI})`}
                onClick={() => select(s.fdi)}
                className="cursor-pointer"
                data-testid={`xray-fold-tooth-${s.fdi}`}
                data-status={st}
              >
                <rect
                  x={-w / 2}
                  y={-d / 2}
                  width={w}
                  height={d}
                  rx={Math.min(w, d) * 0.38}
                  fill={FILL[st]}
                  fillOpacity={st === 'present' ? 0.9 : 0.85}
                  stroke={isSel ? 'var(--jv-accent)' : st === 'missing' ? 'var(--jv-error)' : 'rgba(0,0,0,0.35)'}
                  strokeWidth={isSel ? 2.2 : 1}
                  strokeDasharray={st === 'missing' ? '3 2' : undefined}
                />
              </g>
            );
          })}
        </svg>
      )}

      <div className="absolute top-[calc(48%+14px)] right-3 flex overflow-hidden rounded-md border border-line bg-panel/90 text-[12px]">
        {(['lower', 'upper'] as const).map((a) => (
          <button
            key={a}
            type="button"
            data-testid={`xray-fold-${a}`}
            aria-pressed={arch === a}
            onClick={() => setArch(a)}
            className={`h-7 px-2.5 ${arch === a ? 'bg-accent/15 text-accent' : 'text-fg-2 hover:text-fg'}`}
          >
            {t(`xray.fold.${a}`)}
          </button>
        ))}
      </div>

      <div className="absolute bottom-3 left-3 max-w-[300px] rounded-md border border-line bg-panel/92 p-3 backdrop-blur">
        <p className="text-[10.5px] font-semibold tracking-wider text-fg-3 uppercase">{t('xray.fold.howTitle')}</p>
        <p className="mt-1 text-[12.5px] leading-relaxed text-fg-2">{t('xray.fold.how')}</p>
        <p className="mt-1.5 text-[11.5px] text-warn">{t('xray.fold.template')}</p>
      </div>

      {sel && selected !== null && (
        <div className="absolute right-3 bottom-3 w-[230px] rounded-md border border-line bg-panel/92 p-3 backdrop-blur" data-testid="xray-fold-tooth-card">
          <p className="text-[10.5px] font-semibold tracking-wider text-fg-3 uppercase">{t('xray.annotate.toothTitle', { fdi: selected })}</p>
          <p className="mt-0.5 text-[15px] font-semibold text-fg">{t(`xray.status.${sel.status}`)}</p>
          {sel.status !== 'missing' && (
            <dl className="mt-1.5 grid grid-cols-[1fr_auto] gap-y-1 text-[12px]">
              <dt className="text-fg-3">{t('xray.params.rootScale')}</dt>
              <dd className="text-right text-fg">
                {Math.abs(sel.rootScale - 1) < 0.005
                  ? t('xray.words.template')
                  : sel.rootScale < 1
                    ? t('xray.words.root.less')
                    : t('xray.words.root.more')}
              </dd>
              <dt className="text-fg-3">{t('xray.params.tilt')}</dt>
              <dd className="text-right font-mono text-fg tabular-nums">{`${sel.tiltDeg > 0 ? '+' : ''}${sel.tiltDeg}°`}</dd>
            </dl>
          )}
        </div>
      )}
    </div>
  );
}
