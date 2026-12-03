import { lazy, Suspense, useMemo, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ChevronDown, ChevronUp, Info } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Disclaimer } from '@/components/ui/Disclaimer';
import { useCaseStore } from '@/stores/caseStore';
import { useViewerStore } from '@/stores/viewerStore';
import { xraySession } from '@/services/xraySession';
import { toothKind } from '@/data/demoAnatomy';
import type { AnatomyObject, CaseNote } from '@/types/anatomy';
import { buildStory, StoryPanel, useSceneCamera } from './PatientStory';

const JawScene = lazy(() => import('@/features/viewer3d/JawScene'));

type View = 'upper' | 'lower' | 'all';
const NO_NOTES: CaseNote[] = [];

function explainKey(o: AnatomyObject | undefined): string {
  if (!o) return 'patient.explain.none';
  if (o.type === 'jaw') return o.arch === 'upper' ? 'patient.explain.upperJaw' : 'patient.explain.lowerJaw';
  if (o.type === 'tooth-group') return 'patient.explain.teeth';
  if (o.type === 'tooth' && o.fdiNumber) {
    const k = toothKind(o.fdiNumber);
    return `patient.explain.${k.startsWith('incisor') ? 'incisor' : k}`;
  }
  return 'patient.explain.mesh';
}

function useObjectLabel() {
  const { t } = useTranslation();
  return (o: AnatomyObject | undefined) => {
    if (!o) return t('patient.nothingSelected');
    const name = o.nameIsKey ? t(o.name) : o.name;
    return o.fdiNumber ? `${t('patient.tooth')} ${o.fdiNumber} · ${name}` : name;
  };
}

/** Touch devices get finger hints, mouse devices get mouse hints. */
function useCoarsePointer() {
  const [coarse] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches);
  return coarse;
}

export function PatientMode() {
  const { t } = useTranslation();
  const label = useObjectLabel();
  const coarse = useCoarsePointer();
  const selected = useCaseStore((s) => s.currentCase?.anatomyObjects.find((o) => o.id === s.selectedObjectId));
  const notes = useCaseStore((s) => s.currentCase?.notes ?? NO_NOTES);
  const isSynthetic = useCaseStore((s) => s.currentCase?.isDemo ?? true);
  const isEstimate = useCaseStore((s) => s.currentCase?.sourceType === 'xray-estimate');
  const estimate = useCaseStore((s) => s.currentCase?.estimate);
  const showArch = useCaseStore((s) => s.showArch);
  const showAll = useCaseStore((s) => s.showAll);
  const requestCameraPreset = useViewerStore((s) => s.requestCameraPreset);
  const entry = useSyncExternalStore(xraySession.subscribe, xraySession.get, xraySession.get);
  const [view, setView] = useState<View>('all');
  const [infoOpen, setInfoOpen] = useState(() => typeof window === 'undefined' || window.innerWidth >= 640);
  const [notesOpen, setNotesOpen] = useState(false);

  // story only for an estimated case; statuses are read once per case (the story must not jump while watching)
  const caseId = useCaseStore((s) => s.currentCase?.id);
  const hasImage = !!entry;
  const [storyFor, setStoryFor] = useState<{ caseId?: string; hasImage: boolean; estimate: typeof estimate }>({ caseId, hasImage, estimate });
  if (storyFor.caseId !== caseId || storyFor.hasImage !== hasImage) setStoryFor({ caseId, hasImage, estimate });
  const scenes = useMemo(
    () => (isEstimate ? buildStory(storyFor.estimate, storyFor.hasImage) : []),
    [isEstimate, storyFor],
  );
  const [pos, setPos] = useState<{ caseId?: string; idx: number }>({ caseId, idx: 0 });
  const sceneIdx = pos.caseId === caseId ? pos.idx : 0;
  const setSceneIdx = (idx: number) => setPos({ caseId, idx });
  const scene = scenes[Math.min(sceneIdx, scenes.length - 1)];
  useSceneCamera(isEstimate ? scene : undefined);
  const story = isEstimate && scenes.length > 0;
  const freeScene = !story || scene?.kind === 'free';

  const setArch = (v: View) => {
    setView(v);
    if (v === 'all') showAll();
    else showArch(v);
  };

  const viewBtn = (v: View, testId: string) => (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={view === v}
      onClick={() => setArch(v)}
      className="h-10! flex-1 px-5! text-[14.5px]! sm:flex-none"
    >
      {t(`patient.view.${v}`)}
    </button>
  );

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-bg" data-testid="patient-mode">
      <header className="glass relative z-20 flex h-[52px] shrink-0 items-center gap-3 rounded-none border-0 px-4 shadow-none">
        <div className="hairline absolute inset-x-0 bottom-0" aria-hidden />
        <Logo compact to="/dashboard" />
        <span className="text-[14px] font-semibold text-fg">{t('patient.title')}</span>
        <div className="flex-1" />
        <Link to="/workspace" data-testid="patient-back" className="btn btn-ghost" aria-label={t('patient.back')}>
          <ArrowLeft size={15} aria-hidden />
          <span className="max-sm:hidden">{t('patient.back')}</span>
        </Link>
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col sm:block">
        <div className="relative min-h-0 flex-1 sm:absolute sm:inset-0">
          {/* The X-ray scene shows only the image: the 3D canvas is not kept running hidden underneath
              (a covered full-size WebGL canvas stalled frame production when uncovered in testing). */}
          {story && scene?.kind === 'snapshot' && entry ? (
            <div className="jv-stage jv-fade absolute inset-0 z-[5] flex items-center justify-center p-3 pt-12 sm:pl-[460px]" data-testid="patient-snapshot">
              <p
                data-testid="estimated-label"
                className="glass pointer-events-none absolute inset-x-2 top-3 z-10 mx-auto flex w-fit max-w-[calc(100%-1rem)] items-center gap-2 rounded-[12px] px-3 py-1.5 text-center text-[12.5px] leading-tight text-fg"
              >
                <Info size={14} className="shrink-0 text-fg-3" aria-hidden />
                {t('viewer.estimatedLabel')}
              </p>
              <img src={entry.url} alt={t('xray.image.alt')} className="jv-img-in max-h-full max-w-full rounded-xl border border-line object-contain shadow-[0_30px_80px_-30px_rgba(0,0,0,0.95)]" />
            </div>
          ) : (
            <Suspense fallback={<div className="jv-stage h-full w-full" />}>
              <JawScene variant="patient" showSyntheticLabel={false} className="absolute inset-0 h-full w-full" />
            </Suspense>
          )}

          {isSynthetic && (
            <p className="pointer-events-none absolute top-3 right-3 z-10 text-[12px] text-fg-3 max-sm:left-3">{t('common.syntheticLabel')}</p>
          )}

          {!story && (
            <section
              aria-live="polite"
              data-testid="patient-info"
              className="glass jv-float-in absolute inset-x-2 bottom-2 z-10 overflow-hidden rounded-[16px] sm:inset-x-auto sm:top-5 sm:bottom-auto sm:left-5 sm:w-[380px]"
            >
              <button
                type="button"
                onClick={() => setInfoOpen((v) => !v)}
                aria-expanded={infoOpen}
                className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
              >
                <span className="min-w-0">
                  <span className="block text-[12px] text-fg-3">{t('patient.selected')}</span>
                  <span key={selected?.id ?? 'none'} className="jv-step block truncate text-[18px] font-semibold tracking-[-0.015em] text-fg" data-testid="patient-selected-name">
                    {label(selected)}
                  </span>
                </span>
                {infoOpen ? <ChevronDown size={16} className="text-fg-2" /> : <ChevronUp size={16} className="text-fg-2" />}
              </button>
              {infoOpen && (
                <div className="jv-step border-t border-line px-4 py-3">
                  <p className="text-[15px] leading-relaxed text-fg-2">{t(explainKey(selected))}</p>
                  <p className="mt-2 text-[12px] text-fg-3">{t('patient.educational')}</p>
                  <button
                    type="button"
                    onClick={() => setNotesOpen((v) => !v)}
                    aria-expanded={notesOpen}
                    data-testid="patient-notes-toggle"
                    className="btn btn-ghost btn-sm mt-2 -ml-2.5"
                  >
                    {t('patient.notes.title')}
                    {notesOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                  {notesOpen && (
                    <div
                      className="jv-pop mt-2 max-h-36 overflow-y-auto rounded-[10px] border border-line bg-black/30 p-2.5 text-[13px] text-fg-2"
                      data-testid="patient-notes"
                    >
                      {notes.length > 0 ? (
                        <ul className="space-y-1.5">
                          {notes.map((n) => (
                            <li key={n.id}>{n.text}</li>
                          ))}
                        </ul>
                      ) : (
                        <>
                          <span className="mb-1 block text-[12px] text-fg-3">{t('patient.notes.sampleLabel')}</span>
                          <p>{t('patient.notes.sample')}</p>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </div>

        {story && (
          <StoryPanel
            scenes={scenes}
            index={Math.min(sceneIdx, scenes.length - 1)}
            setIndex={setSceneIdx}
            selectedLabel={selected ? label(selected) : null}
            selectedExplain={selected ? t(explainKey(selected)) : null}
          />
        )}
      </div>

      <footer className="glass relative z-20 shrink-0 rounded-none border-x-0 border-b-0 px-3 pt-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] shadow-none">
        {freeScene && (
          <div className="mx-auto flex max-w-3xl flex-col gap-2 sm:flex-row sm:items-center">
            <div className="seg flex" role="group" aria-label={t('patient.view.label')}>
              {viewBtn('upper', 'patient-show-upper')}
              {viewBtn('lower', 'patient-show-lower')}
              {viewBtn('all', 'patient-show-all')}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="patient-reset"
                onClick={() => requestCameraPreset('reset')}
                className="btn btn-lg"
              >
                {t('patient.reset')}
              </button>
              <span className="min-w-0 flex-1 text-[13px] text-fg-3 sm:flex-none">
                {t(coarse ? 'patient.hint.rotateTouch' : 'patient.hint.rotate')} · {t(coarse ? 'patient.hint.zoomTouch' : 'patient.hint.zoom')}
              </span>
            </div>
          </div>
        )}
        <Disclaimer className={`mx-auto max-w-3xl text-center ${freeScene ? 'mt-2' : ''}`} />
      </footer>
    </div>
  );
}

export default PatientMode;
