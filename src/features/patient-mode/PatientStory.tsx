import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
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
      className="z-10 shrink-0 border-t border-line bg-bg-2 px-4 pt-3 pb-2 sm:absolute sm:top-6 sm:left-4 sm:w-[380px] sm:rounded-lg sm:border sm:bg-bg-2/94 sm:p-4 sm:backdrop-blur"
    >
      <p className="text-[11.5px] tracking-wide text-fg-3 uppercase">{t('patient.story.counter', { n: index + 1, total: scenes.length })}</p>
      <h2 className="mt-0.5 text-[19px] leading-tight font-semibold text-fg" data-testid="patient-story-title">
        {t(`patient.story.${scene.kind}.title`)}
      </h2>
      <p className="mt-1.5 text-[14.5px] leading-relaxed text-fg-2">
        {scene.kind === 'free' && selectedLabel ? (
          <>
            <span className="font-medium text-fg">{selectedLabel}.</span> {selectedExplain}
          </>
        ) : (
          t(`patient.story.${scene.kind}.body`, { teeth, count: scene.teeth.length })
        )}
      </p>
      <div className="mt-3 flex items-center gap-2">
        <div className="flex gap-1" aria-hidden>
          {scenes.map((s, i) => (
            <span key={s.key} className={`h-1.5 rounded-full transition-all ${i === index ? 'w-5 bg-accent' : 'w-1.5 bg-line'}`} />
          ))}
        </div>
        <div className="ml-auto flex gap-2">
          {index > 0 && (
            <button
              type="button"
              data-testid="patient-prev"
              onClick={() => setIndex(index - 1)}
              className="flex h-10 items-center gap-1.5 rounded-md border border-line px-3 text-[14px] text-fg hover:bg-panel-hover"
            >
              <ArrowLeft size={15} />
              <span className="sr-only sm:not-sr-only">{t('patient.story.prev')}</span>
            </button>
          )}
          {last ? (
            <button
              type="button"
              data-testid="patient-restart"
              onClick={() => setIndex(0)}
              className="flex h-10 items-center gap-1.5 rounded-md border border-line px-3 text-[14px] text-fg hover:bg-panel-hover"
            >
              <RotateCcw size={15} />
              {t('patient.story.restart')}
            </button>
          ) : (
            <button
              type="button"
              data-testid="patient-next"
              onClick={() => setIndex(index + 1)}
              className="flex h-10 items-center gap-1.5 rounded-md bg-accent px-4 text-[14px] font-medium text-bg hover:opacity-90"
            >
              {t('patient.story.next')}
              <ArrowRight size={15} />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
