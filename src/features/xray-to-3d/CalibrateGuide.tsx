import { useTranslation } from 'react-i18next';
import type { PanoramicCalibration } from '@/types/xray';

type Guide = keyof PanoramicCalibration;
const GUIDES: Guide[] = ['left', 'right', 'occlusalY', 'upperApexY', 'lowerApexY'];

/** Tiny schematic of a panoramic with one guide highlighted — "where does this line go". */
function GuideSketch({ g }: { g: Guide }) {
  const W = 96;
  const H = 46;
  const L = 16;
  const R = 80;
  const occ = 23;
  const up = 9;
  const lo = 38;
  const teeth = Array.from({ length: 8 }, (_, i) => L + 3 + i * 8);
  const hl = 'var(--jv-accent)';
  const warn = 'var(--jv-warn)';
  const active = (x: Guide) => x === g;
  const stroke = (x: Guide) => (active(x) ? (x === 'occlusalY' ? warn : hl) : 'rgba(150,170,190,0.25)');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="shrink-0 rounded-sm bg-[#05080c]" aria-hidden>
      <path d={`M4 8 Q48 -2 92 8 L92 40 Q48 50 4 40 Z`} fill="#1a2028" />
      {teeth.map((x) => (
        <g key={x}>
          <rect x={x} y={up + 2} width={5} height={occ - up - 3} rx={1.5} fill="#8f969d" opacity={0.55} />
          <rect x={x} y={occ + 1} width={5} height={lo - occ - 3} rx={1.5} fill="#8f969d" opacity={0.55} />
        </g>
      ))}
      <line x1={L} y1={2} x2={L} y2={H - 2} stroke={stroke('left')} strokeWidth={active('left') ? 1.6 : 1} />
      <line x1={R} y1={2} x2={R} y2={H - 2} stroke={stroke('right')} strokeWidth={active('right') ? 1.6 : 1} />
      {(['upperApexY', 'occlusalY', 'lowerApexY'] as Guide[]).map((x) => {
        const y = x === 'upperApexY' ? up : x === 'occlusalY' ? occ : lo;
        return <line key={x} x1={L} y1={y} x2={R} y2={y} stroke={stroke(x)} strokeWidth={active(x) ? 1.6 : 1} />;
      })}
    </svg>
  );
}

export function CalibrateGuide() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-3" data-testid="xray-calibrate-guide">
      <div>
        <h2 className="text-[17px] font-semibold text-fg">{t('xray.calibrate.title')}</h2>
        <p className="mt-1 text-[15px] font-medium text-accent">{t('xray.calibrate.roughly')}</p>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-fg-2">{t('xray.calibrate.body')}</p>
      </div>
      <ul className="flex flex-col gap-2">
        {GUIDES.map((g) => (
          <li key={g} className="flex items-center gap-3 rounded-md border border-line bg-bg-2/60 p-2">
            <GuideSketch g={g} />
            <span className="min-w-0 text-[12.5px] leading-snug">
              <span className="block text-fg">{t(`xray.calibrate.guides.${g}`)}</span>
              <span className="block text-fg-3">{t(`xray.calibrate.hints.${g}`)}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="text-[12px] leading-snug text-fg-3">{t('xray.calibrate.why')}</p>
    </div>
  );
}
