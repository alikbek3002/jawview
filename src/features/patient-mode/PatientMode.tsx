import { lazy, Suspense, useMemo, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ChevronDown, ChevronUp, Hand, RotateCcw, TriangleAlert, ZoomIn, NotebookPen } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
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
      className={`flex-1 rounded-md px-2 py-2 text-[13.5px] font-medium transition-colors sm:flex-none sm:px-3 ${
        view === v ? 'bg-accent/15 text-accent' : 'text-fg-2 hover:bg-panel-hover hover:text-fg'
      }`}
    >
      {t(`patient.view.${v}`)}
    </button>
  );

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-bg" data-testid="patient-mode">
      <header className="relative z-20 flex h-12 shrink-0 items-center gap-3 border-b border-line bg-bg/85 px-3 backdrop-blur">
        <Logo compact />
        <span className="text-[13px] font-medium text-fg">{t('patient.title')}</span>
        <div className="flex-1" />
        <LanguageSwitcher />
        <Link
          to="/workspace"
          data-testid="patient-back"
          className="flex items-center gap-1 rounded-md px-2 py-1.5 text-[12.5px] text-fg-2 hover:text-fg"
        >
          <ArrowLeft size={14} aria-hidden />
          <span className="hidden sm:inline">{t('patient.back')}</span>
        </Link>
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col sm:block">
        <div className="relative min-h-0 flex-1 sm:absolute sm:inset-0">
          {/* The X-ray scene shows only the image: the 3D canvas is not kept running hidden underneath
              (a covered full-size WebGL canvas stalled frame production when uncovered in testing). */}
          {story && scene?.kind === 'snapshot' && entry ? (
            <div className="absolute inset-0 z-[5] flex items-center justify-center bg-bg-2 p-3 pt-12 sm:pl-[420px]" data-testid="patient-snapshot">
              <p
                data-testid="estimated-label"
                className="pointer-events-none absolute inset-x-2 top-2.5 z-10 mx-auto flex w-fit max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-full border border-warn/50 bg-bg/80 px-3 py-1 text-center text-[12px] leading-tight font-medium text-warn"
              >
                <TriangleAlert size={12} className="shrink-0" aria-hidden />
                {t('viewer.estimatedLabel')}
              </p>
              <img src={entry.url} alt={t('xray.image.alt')} className="max-h-full max-w-full rounded-md border border-line object-contain" />
            </div>
          ) : (
            <Suspense fallback={<div className="h-full w-full bg-bg-2" />}>
              <JawScene variant="patient" showSyntheticLabel={false} className="absolute inset-0 h-full w-full" />
            </Suspense>
          )}

          {isSynthetic && (
            <p className="pointer-events-none absolute top-2 left-3 z-10 text-[11px] text-fg-3">{t('common.syntheticLabel')}</p>
          )}

          {!story && (
            <section
              aria-live="polite"
              data-testid="patient-info"
              className="absolute inset-x-2 bottom-2 z-10 rounded-lg border border-line bg-bg-2/92 backdrop-blur sm:inset-x-auto sm:top-8 sm:bottom-auto sm:left-4 sm:w-[340px]"
            >
              <button
                type="button"
                onClick={() => setInfoOpen((v) => !v)}
                aria-expanded={infoOpen}
                className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
              >
                <span className="min-w-0">
                  <span className="block text-[11px] tracking-wide text-fg-3 uppercase">{t('patient.selected')}</span>
                  <span className="block truncate text-[15px] font-semibold text-fg" data-testid="patient-selected-name">
                    {label(selected)}
                  </span>
                </span>
                {infoOpen ? <ChevronDown size={16} className="text-fg-2" /> : <ChevronUp size={16} className="text-fg-2" />}
              </button>
              {infoOpen && (
                <div className="border-t border-line px-3.5 py-2.5">
                  <p className="text-[13.5px] leading-relaxed text-fg-2">{t(explainKey(selected))}</p>
                  <p className="mt-2 text-[11.5px] text-fg-3">{t('patient.educational')}</p>
                  <button
                    type="button"
                    onClick={() => setNotesOpen((v) => !v)}
                    aria-expanded={notesOpen}
                    data-testid="patient-notes-toggle"
                    className="mt-3 flex items-center gap-1.5 text-[12.5px] text-fg-2 hover:text-fg"
                  >
                    <NotebookPen size={13} aria-hidden />
                    {t('patient.notes.title')}
                    {notesOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                  {notesOpen && (
                    <div
                      className="mt-2 max-h-36 overflow-y-auto rounded-md border border-line bg-bg p-2.5 text-[13px] text-fg-2"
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
                          <span className="mb-1 inline-block rounded-sm border border-warn/40 px-1.5 text-[10px] tracking-wide text-warn uppercase">
                            {t('patient.notes.sampleLabel')}
                          </span>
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

      <footer className="relative z-20 shrink-0 border-t border-line bg-bg-2 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {freeScene && (
          <div className="mx-auto flex max-w-3xl flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex gap-1 rounded-lg border border-line p-1">
              {viewBtn('upper', 'patient-show-upper')}
              {viewBtn('lower', 'patient-show-lower')}
              {viewBtn('all', 'patient-show-all')}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="patient-reset"
                onClick={() => requestCameraPreset('reset')}
                className="flex items-center gap-1.5 rounded-md border border-line px-3 py-2 text-[13px] text-fg hover:bg-panel-hover"
              >
                <RotateCcw size={14} aria-hidden />
                {t('patient.reset')}
              </button>
              <span className="flex min-w-0 flex-1 items-center gap-3 text-[12px] text-fg-3 sm:flex-none">
                <span className="flex items-center gap-1">
                  <Hand size={13} aria-hidden />
                  {t(coarse ? 'patient.hint.rotateTouch' : 'patient.hint.rotate')}
                </span>
                <span className="flex items-center gap-1">
                  <ZoomIn size={13} aria-hidden />
                  {t(coarse ? 'patient.hint.zoomTouch' : 'patient.hint.zoom')}
                </span>
              </span>
            </div>
          </div>
        )}
        <Disclaimer className={`mx-auto max-w-3xl justify-center text-center ${freeScene ? 'mt-1.5' : ''}`} />
      </footer>
    </div>
  );
}

export default PatientMode;
