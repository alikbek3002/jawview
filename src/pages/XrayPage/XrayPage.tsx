import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  GitFork,
  Layers2,
  Loader2,
  MonitorSmartphone,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { Disclaimer } from '@/components/ui/Disclaimer';
import { DEFAULT_CALIBRATION, statusCounts, TOOTH_STATUSES } from '@/engines/xray/calibration';
import { SAMPLE_CALIBRATION, sampleEstimate } from '@/engines/xray/syntheticPanoramic';
import { xraySession } from '@/services/xraySession';
import { useCaseStore } from '@/stores/caseStore';
import { useViewerStore } from '@/stores/viewerStore';
import { useGo } from '@/app/useGo';
import { useXrayEditor, XRAY_STEPS, type XrayStep } from '@/features/xray-to-3d/xrayEditorStore';
import { XrayImageView, STATUS_DOT } from '@/features/xray-to-3d/XrayImageView';
import {
  ArchControls,
  BrushBar,
  ChangeToast,
  NeuralChip,
  ToothEditor,
  useAnnotateShortcuts,
} from '@/features/xray-to-3d/AnnotatePanel';
import { CalibrateGuide } from '@/features/xray-to-3d/CalibrateGuide';
import { ArchFoldView } from '@/features/xray-to-3d/ArchFoldView';
import { XrayBlendView } from '@/features/xray-to-3d/XrayBlendView';
import { LoadStep, startWithSample } from '@/features/xray-to-3d/LoadStep';
import { focusTargetFor, syncEstimateCase } from '@/features/xray-to-3d/estimateCase';

const JawScene = lazy(() => import('@/features/viewer3d/JawScene'));

function useXraySessionEntry() {
  return useSyncExternalStore(xraySession.subscribe, xraySession.get, xraySession.get);
}

function useIsPhone() {
  const q = '(max-width: 639px)';
  const [phone, setPhone] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(q).matches);
  useEffect(() => {
    const m = window.matchMedia?.(q);
    if (!m) return;
    const on = () => setPhone(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return phone;
}

/** Live sync while annotating: throttled updateEstimate on every change. */
function useLiveEstimateSync(active: boolean) {
  const params = useXrayEditor((s) => s.params);
  const timer = useRef<number | null>(null);
  useEffect(() => {
    if (!active) return;
    if (timer.current !== null) return;
    timer.current = window.setTimeout(() => {
      timer.current = null;
      syncEstimateCase();
    }, 90);
  }, [params, active]);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = null;
    },
    [],
  );
}

/**
 * Selection is shared both ways: a click on a tooth in the X-ray selects (and turns the
 * camera to) it in 3D; a click on a tooth in 3D selects it on the X-ray.
 */
function useSelectionBridge(active: boolean) {
  useEffect(() => {
    if (!active) return;
    let focusTimer: number | undefined;
    const unEditor = useXrayEditor.subscribe((s, prev) => {
      const fdiChanged = s.selectedFdi !== prev.selectedFdi;
      const clicked = s.lastChange && s.lastChange !== prev.lastChange;
      if (!fdiChanged && !clicked) return;
      const fdi = s.selectedFdi;
      if (fdi === null) return;
      window.clearTimeout(focusTimer);
      // after the live sync rebuilt the model (missing teeth have no mesh)
      focusTimer = window.setTimeout(() => {
        const cs = useCaseStore.getState();
        const id = `tooth-${fdi}`;
        const exists = cs.currentCase?.anatomyObjects.some((o) => o.id === id);
        if (cs.selectedObjectId !== (exists ? id : null)) cs.select(exists ? id : null);
        const target = focusTargetFor(fdi);
        if (target) useViewerStore.getState().requestFocus(target);
      }, 260);
    });
    const unCase = useCaseStore.subscribe((s, prev) => {
      if (s.selectedObjectId === prev.selectedObjectId) return;
      const m = s.selectedObjectId?.match(/^tooth-(\d\d)$/);
      if (m) useXrayEditor.getState().select(Number(m[1]));
    });
    return () => {
      window.clearTimeout(focusTimer);
      unEditor();
      unCase();
    };
  }, [active]);
}

const STEP_ICON: Record<XrayStep, string> = { load: '1', calibrate: '2', annotate: '3', result: '4' };

function Stepper({ step, hasImage, go }: { step: XrayStep; hasImage: boolean; go: (s: XrayStep) => void }) {
  const { t } = useTranslation();
  const cur = XRAY_STEPS.indexOf(step);
  return (
    <ol className="flex items-center gap-0.5" aria-label={t('xray.steps.label')}>
      {XRAY_STEPS.map((s, i) => {
        const done = i < cur;
        const active = s === step;
        return (
          <li key={s} className="flex items-center">
            {i > 0 && <span className={`mx-1 h-px w-5 ${done || active ? 'bg-accent/50' : 'bg-line'}`} aria-hidden />}
            <button
              type="button"
              data-testid={`xray-step-${s}`}
              aria-current={active ? 'step' : undefined}
              disabled={s !== 'load' && !hasImage}
              onClick={() => go(s)}
              className={`flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] whitespace-nowrap disabled:opacity-35 ${
                active ? 'bg-accent/15 text-fg' : done ? 'text-accent hover:bg-panel-hover' : 'text-fg-2 hover:bg-panel-hover hover:text-fg'
              }`}
            >
              {done ? (
                <Check size={13} />
              ) : (
                <span className={`font-mono text-[11px] ${active ? 'text-accent' : 'text-fg-3'}`}>{STEP_ICON[s]}</span>
              )}
              <span className="hidden md:inline">{t(`xray.steps.${s}`)}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function Legend() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-fg-3">
      {TOOTH_STATUSES.map((s) => (
        <span key={s} className="flex items-center gap-1">
          <span className={`h-2.5 w-2.5 rounded-[2px] ${STATUS_DOT[s]}`} />
          {t(`xray.status.${s}`)}
        </span>
      ))}
    </div>
  );
}

const btnGhost =
  'flex h-9 items-center gap-1.5 rounded-md border border-line px-3 text-[13px] text-fg-2 hover:bg-panel-hover hover:text-fg';
const btnPrimary =
  'flex h-9 items-center gap-1.5 rounded-md bg-accent px-3.5 text-[13px] font-medium text-bg hover:opacity-90 disabled:opacity-60';

function ScenePreview({ children }: { children?: React.ReactNode }) {
  return (
    <div className="relative h-full min-h-0 w-full overflow-hidden bg-bg-2" data-testid="xray-3d-preview">
      <Suspense fallback={<div className="h-full w-full bg-bg-2" />}>
        <JawScene variant="preview" showSyntheticLabel={false} className="absolute inset-0 h-full w-full" />
      </Suspense>
      {children}
    </div>
  );
}

function PhoneFlow() {
  const { t } = useTranslation();
  const entry = useXraySessionEntry();
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      if (!xraySession.get()) {
        await startWithSample();
        useXrayEditor.getState().applyStatuses(sampleEstimate());
      }
      syncEstimateCase();
      setReady(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4" data-testid="xray-phone">
      <h1 className="text-[16px] font-semibold text-fg">{t('xray.load.title')}</h1>
      <p className="text-[13px] leading-relaxed text-fg-2">{t('xray.phone.body')}</p>
      {entry && <img src={entry.url} alt={t('xray.image.alt')} className="w-full rounded-sm border border-line" />}
      {ready ? (
        <div className="h-[360px] shrink-0 overflow-hidden rounded-md border border-line">
          <ScenePreview />
        </div>
      ) : (
        <button type="button" data-testid="xray-use-sample" disabled={busy} onClick={() => void run()} className={`${btnPrimary} h-11 justify-center`}>
          {entry ? t('xray.phone.build') : t('xray.load.sample')}
        </button>
      )}
      <p className="flex items-start gap-1.5 text-[12px] text-fg-3">
        <MonitorSmartphone size={14} className="mt-px shrink-0" />
        {t('xray.phone.desktop')}
      </p>
      <Disclaimer className="mt-auto" />
    </div>
  );
}

/** Summary of what was marked, as chips: "missing 47 · 25", "implant 46"… */
function MarkSummary() {
  const { t } = useTranslation();
  const params = useXrayEditor((s) => s.params);
  const groups = (['missing', 'implant', 'crown'] as const)
    .map((st) => ({ st, fdis: Object.values(params.teeth).filter((x) => x.status === st).map((x) => x.fdi) }))
    .filter((g) => g.fdis.length);
  if (!groups.length) return <p className="text-[12.5px] text-fg-3">{t('xray.result.none')}</p>;
  return (
    <ul className="flex flex-col gap-1.5" data-testid="xray-mark-summary">
      {groups.map((g) => (
        <li key={g.st} className="flex items-center gap-2 text-[13px]">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-[2px] ${STATUS_DOT[g.st]}`} />
          <span className="text-fg-2">{t(`xray.status.${g.st}`)}</span>
          <span className="ml-auto font-mono text-fg tabular-nums">{g.fdis.join(' · ')}</span>
        </li>
      ))}
    </ul>
  );
}

export default function XrayPage() {
  const { t } = useTranslation();
  const { go: goRoute, pending } = useGo();
  const phone = useIsPhone();
  const entry = useXraySessionEntry();
  const step = useXrayEditor((s) => s.step);
  const sessionVersion = useXrayEditor((s) => s.sessionVersion);
  const setStep = useXrayEditor((s) => s.setStep);
  const setCalib = useXrayEditor((s) => s.setCalib);
  const params = useXrayEditor((s) => s.params);
  const [resultView, setResultView] = useState<'fold' | 'blend'>('fold');

  // A new image arrived (Import Center, or a reload lost the old one)
  useEffect(() => {
    const ed = useXrayEditor.getState();
    if (entry && entry.version !== sessionVersion) ed.begin(entry.version, entry.meta.isSynthetic ? SAMPLE_CALIBRATION : undefined);
    else if (!entry && ed.step !== 'load') ed.reset();
  }, [entry, sessionVersion]);

  const live = !!entry && (step === 'annotate' || step === 'result');
  useLiveEstimateSync(live);
  useSelectionBridge(live);
  useAnnotateShortcuts(!!entry && step === 'annotate' && !phone);

  const go = (s: XrayStep) => {
    if (s !== 'load' && !xraySession.get()) return;
    if (s === 'annotate' || s === 'result') syncEstimateCase();
    setStep(s);
  };

  const finish = (path: '/workspace' | '/patient') => {
    syncEstimateCase();
    void goRoute(path);
  };

  const discard = () => {
    xraySession.clear();
    useXrayEditor.getState().reset();
  };

  const counts = statusCounts(params);

  const header = (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line bg-panel px-3">
      <Logo to="/dashboard" />
      <span className="h-5 w-px bg-line" aria-hidden />
      <span className="text-[14px] font-semibold whitespace-nowrap text-fg">{t('xray.title')}</span>
      {!phone && (
        <div className="mx-auto">
          <Stepper step={step} hasImage={!!entry} go={go} />
        </div>
      )}
      <div className={`flex items-center gap-2 ${phone ? 'ml-auto' : ''}`}>
        {!phone && (
          <span
            className="hidden items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[12px] text-fg-2 xl:flex"
            title={t('xray.load.privacy')}
          >
            <ShieldCheck size={13} className="text-accent" />
            {t('xray.privacyChip')}
          </span>
        )}
        {!phone && entry && (step === 'annotate' || step === 'result') && (
          <button type="button" data-testid="xray-done" onClick={() => finish('/workspace')} className={btnPrimary} disabled={!!pending}>
            {pending === '/workspace' ? <Loader2 size={14} className="animate-spin" /> : null}
            {t('xray.done')}
          </button>
        )}
        <LanguageSwitcher />
      </div>
    </header>
  );

  const footer = (
    <footer className="flex h-7 shrink-0 items-center gap-3 border-t border-line bg-panel px-3 text-[11.5px] text-fg-3">
      <span data-testid="xray-disclaimer" className="min-w-0 truncate">
        <Disclaimer />
      </span>
      <span className="ml-auto hidden whitespace-nowrap md:inline">{t('xray.footerPrivacy')}</span>
    </footer>
  );

  if (phone) {
    return (
      <div className="fixed inset-0 flex flex-col bg-bg text-fg">
        {header}
        <PhoneFlow />
        <span data-testid="xray-disclaimer" className="sr-only">
          {t('common.disclaimer')}
        </span>
      </div>
    );
  }

  const meta = entry?.meta;

  const imageInfo = (
    <div className="flex h-9 shrink-0 items-center gap-2 border-b border-line px-3 text-[12px]">
      <span className="truncate text-fg-2" title={meta?.fileName}>
        {meta?.isSynthetic ? t('xray.image.sampleTitle') : meta?.fileName}
      </span>
      <span className="font-mono text-[11px] text-fg-3 tabular-nums">
        {meta?.width}×{meta?.height}
      </span>
      {meta?.isSynthetic && (
        <span className="rounded-sm border border-warn/40 px-1.5 py-px text-[10.5px] tracking-wide text-warn uppercase">
          {t('xray.image.synthetic')}
        </span>
      )}
      <div className="ml-auto">{step !== 'calibrate' && <Legend />}</div>
    </div>
  );

  let body: React.ReactNode;
  if (step === 'load' || !entry) {
    body = (
      <main className="min-h-0 flex-1">
        <LoadStep />
      </main>
    );
  } else if (step === 'calibrate') {
    body = (
      <div className="flex min-h-0 flex-1">
        <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-bg-2">
          {imageInfo}
          <div className="min-h-0 flex-1 p-3">
            <XrayImageView url={entry.url} width={entry.meta.width} height={entry.meta.height} mode="calibrate" />
          </div>
        </main>
        <aside className="flex w-[360px] shrink-0 flex-col border-l border-line bg-panel" data-testid="xray-side-panel">
          <div className="jv-scroll min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <CalibrateGuide />
            <button
              type="button"
              onClick={() => setCalib(meta?.isSynthetic ? SAMPLE_CALIBRATION : DEFAULT_CALIBRATION)}
              className={`${btnGhost} mt-3`}
            >
              <RotateCcw size={13} />
              {t('xray.calibrate.reset')}
            </button>
          </div>
          <div className="flex shrink-0 items-center gap-2 border-t border-line px-4 py-3">
            <button type="button" onClick={discard} className={btnGhost}>
              <X size={13} />
              {t('xray.nav.discard')}
            </button>
            <button type="button" data-testid="xray-next" onClick={() => go('annotate')} className={`${btnPrimary} ml-auto`}>
              {t('xray.nav.toAnnotate')}
              <ArrowRight size={13} />
            </button>
          </div>
        </aside>
      </div>
    );
  } else if (step === 'annotate') {
    body = (
      <div className="flex min-h-0 flex-1">
        <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-bg-2">
          {imageInfo}
          <div className="min-h-0 flex-1 p-3">
            <XrayImageView url={entry.url} width={entry.meta.width} height={entry.meta.height} mode="annotate" />
          </div>
          <BrushBar isSynthetic={!!meta?.isSynthetic} />
        </main>
        <aside
          className="flex w-[44%] max-w-[620px] min-w-[420px] shrink-0 flex-col border-l border-line bg-panel"
          data-testid="xray-side-panel"
        >
          <div className="relative min-h-0 flex-1">
            <ScenePreview>
              <ChangeToast />
            </ScenePreview>
          </div>
          <div className="flex shrink-0 flex-col gap-3 border-t border-line px-4 py-3" data-testid="xray-annotate-panel">
            <ToothEditor />
            <div className="h-px bg-line" />
            <ArchControls />
            <div className="flex items-center gap-2">
              <NeuralChip />
              <button type="button" data-testid="xray-next" onClick={() => go('result')} className={`${btnGhost} ml-auto shrink-0`}>
                {t('xray.nav.toResult')}
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </aside>
      </div>
    );
  } else {
    body = (
      <div className="flex min-h-0 flex-1">
        <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-bg">
          <div className="flex h-10 shrink-0 items-center gap-2 border-b border-line px-3">
            <div role="tablist" className="flex overflow-hidden rounded-md border border-line text-[12.5px]">
              <button
                type="button"
                role="tab"
                data-testid="xray-result-fold"
                aria-selected={resultView === 'fold'}
                onClick={() => setResultView('fold')}
                className={`flex h-7 items-center gap-1.5 px-3 ${resultView === 'fold' ? 'bg-accent/15 text-accent' : 'text-fg-2 hover:text-fg'}`}
              >
                <GitFork size={13} />
                {t('xray.result.tabs.fold')}
              </button>
              <button
                type="button"
                role="tab"
                data-testid="xray-result-blend"
                aria-selected={resultView === 'blend'}
                onClick={() => setResultView('blend')}
                className={`flex h-7 items-center gap-1.5 border-l border-line px-3 ${resultView === 'blend' ? 'bg-accent/15 text-accent' : 'text-fg-2 hover:text-fg'}`}
              >
                <Layers2 size={13} />
                {t('xray.result.tabs.blend')}
              </button>
            </div>
            <span className="ml-auto text-[12px] text-fg-3">{t(`xray.result.tabHint.${resultView}`)}</span>
          </div>
          <div className="relative min-h-0 flex-1">
            {resultView === 'fold' ? (
              <ArchFoldView url={entry.url} width={entry.meta.width} height={entry.meta.height} />
            ) : (
              <XrayBlendView />
            )}
          </div>
        </main>
        <aside className="flex w-[340px] shrink-0 flex-col border-l border-line bg-panel" data-testid="xray-side-panel">
          <div className="jv-scroll flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
            <div>
              <h2 className="text-[17px] font-semibold text-fg">{t('xray.result.title')}</h2>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-fg-2">{t('xray.result.body')}</p>
            </div>
            {/* one 3D canvas at a time: in "X-ray ↔ 3D" the model is in the main view */}
            {resultView === 'fold' && (
              <div className="h-[220px] shrink-0 overflow-hidden rounded-md border border-line">
                <ScenePreview />
              </div>
            )}
            <section>
              <h3 className="mb-2 text-[10.5px] font-semibold tracking-wider text-fg-3 uppercase">{t('xray.result.marked')}</h3>
              <MarkSummary />
              <p className="mt-2 text-[11.5px] text-fg-3">{t('xray.result.rest', { n: counts.present })}</p>
            </section>
          </div>
          <div className="flex shrink-0 flex-col gap-2 border-t border-line px-4 py-3">
            <button
              type="button"
              data-testid="xray-open-workspace"
              onClick={() => finish('/workspace')}
              disabled={!!pending}
              className={`${btnPrimary} justify-center`}
            >
              {pending === '/workspace' && <Loader2 size={14} className="animate-spin" />}
              {t('xray.result.openWorkspace')}
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={() => go('annotate')} className={`${btnGhost} shrink-0 justify-center`} title={t('xray.nav.back')}>
                <ArrowLeft size={13} />
                <span className="sr-only">{t('xray.nav.back')}</span>
              </button>
              <button
                type="button"
                data-testid="xray-patient-view"
                onClick={() => finish('/patient')}
                disabled={!!pending}
                className={`${btnGhost} flex-1 justify-center`}
              >
                {pending === '/patient' ? <Loader2 size={13} className="animate-spin" /> : <MonitorSmartphone size={13} />}
                {t('xray.result.patient')}
              </button>
            </div>
          </div>
        </aside>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-bg text-[13px] text-fg" data-testid="xray-page">
      {header}
      {body}
      {footer}
    </div>
  );
}
