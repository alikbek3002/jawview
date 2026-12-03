import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { JawEstimateParams, ToothStatus } from '@/types/xray';
import { useCaseStore } from '@/stores/caseStore';
import { useViewerStore } from '@/stores/viewerStore';
import { focusTargetFor } from '@/features/xray-to-3d/estimateCase';

/**
 * Patient Mode for an estimated case as a short story (direction B):
 * your X-ray → the estimated 3D → what the doctor marked (one scene per kind) → explore.
 * Plain language, two sentences per scene, no diagnosis.
 */

export interface StoryScene {
  key: string;
  kind: 'snapshot' | 'model' | ToothStatus | 'free';
  teeth: number[];
}

const MARK_ORDER: ToothStatus[] = ['implant', 'crown', 'missing'];

export function buildStory(estimate: JawEstimateParams | undefined, hasImage: boolean): StoryScene[] {
  const out: StoryScene[] = [];
  if (hasImage) out.push({ key: 'snapshot', kind: 'snapshot', teeth: [] });
  out.push({ key: 'model', kind: 'model', teeth: [] });
  for (const st of MARK_ORDER) {
    const teeth = Object.values(estimate?.teeth ?? {})
      .filter((x) => x.status === st)
      .map((x) => x.fdi);
    if (teeth.length) out.push({ key: st, kind: st, teeth });
  }
  out.push({ key: 'free', kind: 'free', teeth: [] });
  return out;
}

/** Camera + highlight for a scene; runs when the scene changes. */
export function useSceneCamera(scene: StoryScene | undefined) {
  useEffect(() => {
    if (!scene) return;
    const cs = useCaseStore.getState();
    const vs = useViewerStore.getState();
    cs.showAll();
    // the marked teeth are tinted and gaps are marked, like "Changes from the X-ray" in the workspace
    vs.setHighlightChanges(scene.kind === 'implant' || scene.kind === 'crown' || scene.kind === 'missing' || scene.kind === 'free');
    if (scene.teeth.length) {
      const first = scene.teeth[0];
      const id = `tooth-${first}`;
      const exists = cs.currentCase?.anatomyObjects.some((o) => o.id === id);
      cs.select(exists ? id : null);
      const target = focusTargetFor(first);
      // after showAll the meshes are visible again; focus on the next frame
      const timer = window.setTimeout(() => {
        if (target) vs.requestFocus(target);
        else vs.requestCameraPreset('front');
      }, 60);
      return () => window.clearTimeout(timer);
    }
    if (scene.kind !== 'free') {
      cs.select(null);
      vs.requestCameraPreset(scene.kind === 'model' ? 'iso' : 'front');
    }
  }, [scene]);
}

export function StoryPanel({
  scenes,
  index,
  setIndex,
  selectedLabel,
  selectedExplain,
}: {
  scenes: StoryScene[];
  index: number;
  setIndex: (i: number) => void;
  selectedLabel: string | null;
  selectedExplain: string | null;
}) {
  const { t } = useTranslation();
  const scene = scenes[index];
  const teeth = useMemo(() => scene?.teeth.join(', ') ?? '', [scene]);
  if (!scene) return null;
  const last = index === scenes.length - 1;
  return (
    <section
      aria-live="polite"
      data-testid="patient-story"
      data-scene={scene.key}
      className="z-10 shrink-0 border-t border-line bg-panel px-4 pt-4 pb-3 sm:absolute sm:top-4 sm:left-4 sm:w-[400px] sm:rounded-lg sm:border sm:p-5 sm:shadow-md"
    >
      <p className="text-[13px] text-fg-3">{t('patient.story.counter', { n: index + 1, total: scenes.length })}</p>
      <h2 className="mt-1 text-[22px] leading-tight font-semibold text-fg" data-testid="patient-story-title">
        {t(`patient.story.${scene.kind}.title`)}
      </h2>
      <p className="mt-2 text-[16px] leading-relaxed text-fg-2">
        {scene.kind === 'free' && selectedLabel ? (
          <>
            <span className="font-medium text-fg">{selectedLabel}.</span> {selectedExplain}
          </>
        ) : (
          t(`patient.story.${scene.kind}.body`, { teeth, count: scene.teeth.length })
        )}
      </p>
      <div className="mt-4 flex items-center gap-2">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-line" aria-hidden>
          <div className="h-full rounded-full bg-fg-3 transition-all" style={{ width: `${((index + 1) / scenes.length) * 100}%` }} />
        </div>
        <div className="flex gap-2">
          {index > 0 && (
            <button
              type="button"
              data-testid="patient-prev"
              onClick={() => setIndex(index - 1)}
              className="btn btn-lg"
              aria-label={t('patient.story.prev')}
            >
              <ArrowLeft size={16} />
              <span className="max-sm:hidden">{t('patient.story.prev')}</span>
            </button>
          )}
          {last ? (
            <button
              type="button"
              data-testid="patient-restart"
              onClick={() => setIndex(0)}
              className="btn btn-lg"
            >
              {t('patient.story.restart')}
            </button>
          ) : (
            <button
              type="button"
              data-testid="patient-next"
              onClick={() => setIndex(index + 1)}
              className="btn btn-primary btn-lg"
            >
              {t('patient.story.next')}
              <ArrowRight size={16} />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
