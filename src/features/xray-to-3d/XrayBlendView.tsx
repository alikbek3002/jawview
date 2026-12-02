import { lazy, Suspense, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { xraySession } from '@/services/xraySession';

const JawScene = lazy(() => import('@/features/viewer3d/JawScene'));

/**
 * "X-ray ↔ 3D": the source panoramic lies over the estimated model like a film;
 * the slider fades from the image to the 3D. The two are NOT registered to each other
 * (a panoramic is an unrolled arch) — this is a visual bridge, not an overlay to measure on.
 */
export function XrayBlendView({ initial = 0.5, testId = 'xray-blend-view' }: { initial?: number; testId?: string }) {
  const { t } = useTranslation();
  const entry = useSyncExternalStore(xraySession.subscribe, xraySession.get, xraySession.get);
  const [v, setV] = useState(initial);
  return (
    <div className="relative h-full min-h-0 w-full overflow-hidden bg-bg-2" data-testid={testId}>
      <Suspense fallback={<div className="h-full w-full bg-bg-2" />}>
        <JawScene variant="preview" showSyntheticLabel={false} className="absolute inset-0 h-full w-full" />
      </Suspense>
      {entry && (
        <img
          src={entry.url}
          alt={t('xray.image.alt')}
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-contain mix-blend-screen"
          style={{ opacity: 1 - v }}
        />
      )}
      <div className="absolute inset-x-0 bottom-3 z-10 mx-auto flex w-[min(420px,90%)] items-center gap-3 rounded-full border border-line bg-panel/92 px-4 py-2 backdrop-blur">
        <span className="text-[12px] text-fg-2">{t('xray.blend.image')}</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={v}
          data-testid="xray-blend-slider"
          aria-label={t('xray.blend.aria')}
          onChange={(e) => setV(Number(e.target.value))}
          className="min-w-0 flex-1 accent-[var(--jv-accent)]"
        />
        <span className="text-[12px] text-fg-2">3D</span>
      </div>
      {!entry && (
        <p className="absolute top-12 left-1/2 z-10 -translate-x-1/2 rounded-md border border-line bg-panel/90 px-3 py-1.5 text-[12px] text-fg-3">
          {t('workspace.xray.noImage')}
        </p>
      )}
    </div>
  );
}

export default XrayBlendView;
