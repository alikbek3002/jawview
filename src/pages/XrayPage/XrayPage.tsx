import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Check, Loader2 } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Disclaimer } from '@/components/ui/Disclaimer';
import { DEFAULT_CALIBRATION, statusCounts } from '@/engines/xray/calibration';
import { SAMPLE_CALIBRATION, sampleEstimate } from '@/engines/xray/syntheticPanoramic';
import { xraySession } from '@/services/xraySession';
import { useCaseStore } from '@/stores/caseStore';
import { useViewerStore } from '@/stores/viewerStore';
import { useGo } from '@/app/useGo';
import { useXrayEditor, XRAY_STEPS, type XrayStep } from '@/features/xray-to-3d/xrayEditorStore';
import { XrayImageView, STATUS_DOT } from '@/features/xray-to-3d/XrayImageView';
import { StatusLegend } from '@/features/xray-to-3d/StatusLegend';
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

/** Four numbered steps; done ones show a check, the current one is filled. */
function Stepper({ step, hasImage, go }: { step: XrayStep; hasImage: boolean; go: (s: XrayStep) => void }) {
  const { t } = useTranslation();
  const cur = XRAY_STEPS.indexOf(step);
  return (
    <ol className="flex items-center gap-1" aria-label={t('xray.steps.label')}>
      {XRAY_STEPS.map((s, i) => {
        const done = i < cur;
        const active = s === step;
        return (
          <li key={s} className="flex items-center">
            {i > 0 && (
              <span className="relative mx-1.5 h-px w-8 overflow-hidden rounded-full bg-line-strong" aria-hidden>
                <span
                  className="absolute inset-0 origin-left bg-gradient-to-r from-accent to-accent-2 transition-transform duration-500 ease-[var(--jv-ease-out)]"
                  style={{ transform: `scaleX(${done || active ? 1 : 0})` }}
                />
              </span>
            )}
            <button
              type="button"
              data-testid={`xray-step-${s}`}
              aria-current={active ? 'step' : undefined}
              disabled={s !== 'load' && !hasImage}
              onClick={() => go(s)}
              className={`flex h-8 items-center gap-2 rounded-lg px-2 text-[13px] whitespace-nowrap transition-colors duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 ${
                active ? 'font-medium text-fg' : done ? 'text-fg-2 hover:text-fg' : 'text-fg-3 hover:text-fg-2'
              }`}
            >
              <span
                className={`flex h-[22px] w-[22px] items-center justify-center rounded-full text-[12px] font-semibold tabular-nums transition-[background-color,box-shadow,border-color] duration-300 ${
                  active
                    ? 'bg-accent-strong text-white shadow-[0_0_0_4px_rgba(61,126,255,0.18),0_0_18px_rgba(61,126,255,0.55)]'
                    : done
                      ? 'border border-accent/60 bg-accent/10 text-accent'
                      : 'border border-line-strong text-fg-3'
                }`}
                aria-hidden
              >
                {done ? <Check size={12} strokeWidth={3} /> : i + 1}
              </span>
              <span className="max-md:sr-only">{t(`xray.steps.${s}`)}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

const btnPrimary = 'btn btn-primary';

function ScenePreview({ children }: { children?: React.ReactNode }) {
  return (
    <div className="relative h-full min-h-0 w-full overflow-hidden" data-testid="xray-3d-preview">
      <Suspense fallback={<div className="jv-stage h-full w-full" />}>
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
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-5" data-testid="xray-phone">
      <h1 className="text-gradient text-[24px] leading-tight font-semibold tracking-[-0.025em]">{t('xray.load.title')}</h1>
      <p className="text-[15px] leading-relaxed text-fg-2">{t('xray.phone.body')}</p>
      {entry && <img src={entry.url} alt={t('xray.image.alt')} className="jv-img-in w-full rounded-xl border border-line shadow-[0_16px_40px_-20px_rgba(0,0,0,0.9)]" />}
      {ready ? (
        <div className="jv-pop h-[360px] shrink-0 overflow-hidden rounded-xl border border-line">
          <ScenePreview />
        </div>
      ) : (
        <button type="button" data-testid="xray-use-sample" disabled={busy} onClick={() => void run()} className="btn btn-primary btn-lg w-full">
          {busy && <Loader2 size={15} className="animate-spin" />}
          {entry ? t('xray.phone.build') : t('xray.load.sample')}
        </button>
      )}
      <p className="text-[13px] text-fg-3">{t('xray.phone.desktop')}</p>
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
  if (!groups.length) return <p className="text-[13px] text-fg-3">{t('xray.result.none')}</p>;
  return (
    <ul className="flex flex-col divide-y divide-line border-y border-line" data-testid="xray-mark-summary">
      {groups.map((g) => (
        <li key={g.st} className="flex items-center gap-2 py-2 text-[14px]">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${STATUS_DOT[g.st]}`} />
          <span className="text-fg-2">{t(`xray.status.${g.st}`)}</span>
          <span className="ml-auto font-medium text-fg tabular-nums">{g.fdis.join(', ')}</span>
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

  // one way forward per screen: the "Done" button lives on the last step only (no duplicate in the header)
  const header = (
    <header className="glass relative z-20 grid h-[52px] shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-none border-0 px-3 shadow-none max-sm:flex">
      <div className="flex min-w-0 items-center gap-3">
        <Logo to="/dashboard" compact />
        <span className="truncate text-[14px] font-semibold text-fg">{t('xray.title')}</span>
      </div>
      {!phone ? <Stepper step={step} hasImage={!!entry} go={go} /> : <span />}
      <div className="flex items-center justify-end gap-2">
        {!phone && (
          <Link to="/dashboard" className="btn btn-ghost btn-sm">
            {t('xray.nav.exit')}
          </Link>
        )}
      </div>
      <div className="hairline absolute inset-x-0 bottom-0" aria-hidden />
    </header>
  );

  const footer = (
    <footer className="flex h-7 shrink-0 items-center gap-4 border-t border-line bg-bg px-3 text-[12px] text-fg-3">
      <span data-testid="xray-disclaimer" className="min-w-0 truncate">
        <Disclaimer />
      </span>
      <span className="ml-auto whitespace-nowrap max-md:hidden">{t('xray.footerPrivacy')}</span>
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
    <div className="flex h-10 shrink-0 items-center gap-3 border-b border-line px-3 text-[13px]">
      <span className="truncate font-medium text-fg" title={meta?.fileName}>
        {meta?.isSynthetic ? t('xray.image.sampleTitle') : meta?.fileName}
      </span>
      <span className="text-[12px] text-fg-3 tabular-nums max-lg:hidden">
        {meta?.width} × {meta?.height}
      </span>
      {step !== 'calibrate' && <StatusLegend className="ml-auto max-lg:hidden" />}
    </div>
  );

  let body: React.ReactNode;
  if (step === 'load' || !entry) {
    body = (
      <main key="load" className="jv-step min-h-0 flex-1">
        <LoadStep />
      </main>
    );
  } else if (step === 'calibrate') {
    body = (
      <div key="calibrate" className="jv-step flex min-h-0 flex-1">
        <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-bg-2">
          {imageInfo}
          <div className="min-h-0 flex-1 p-5">
            <XrayImageView url={entry.url} width={entry.meta.width} height={entry.meta.height} mode="calibrate" />
          </div>
        </main>
        <aside className="flex w-[360px] shrink-0 flex-col border-l border-line bg-gradient-to-b from-panel-2 to-panel" data-testid="xray-side-panel">
          <div className="jv-scroll min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <CalibrateGuide />
            <button
              type="button"
              onClick={() => setCalib(meta?.isSynthetic ? SAMPLE_CALIBRATION : DEFAULT_CALIBRATION)}
              className="btn btn-sm mt-4"
            >
              {t('xray.calibrate.reset')}
            </button>
          </div>
          <div className="flex shrink-0 items-center gap-2 border-t border-line px-4 py-3">
            <button type="button" onClick={discard} className="btn btn-ghost">
              {t('xray.nav.discard')}
            </button>
            <button type="button" data-testid="xray-next" onClick={() => go('annotate')} className={`${btnPrimary} ml-auto`}>
              {t('xray.nav.toAnnotate')}
              <ArrowRight size={14} />
            </button>
          </div>
        </aside>
      </div>
    );
  } else if (step === 'annotate') {
    body = (
      <div key="annotate" className="jv-step flex min-h-0 flex-1">
        <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-bg-2">
          {imageInfo}
          <div className="min-h-0 flex-1 p-4">
            <XrayImageView url={entry.url} width={entry.meta.width} height={entry.meta.height} mode="annotate" />
          </div>
          <BrushBar isSynthetic={!!meta?.isSynthetic} />
        </main>
        <aside
          className="flex w-[44%] max-w-[620px] min-w-[420px] shrink-0 flex-col border-l border-line bg-gradient-to-b from-panel-2 to-panel"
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
            <div className="flex items-center gap-2 border-t border-line pt-3">
              <NeuralChip />
              <button type="button" data-testid="xray-next" onClick={() => go('result')} className={`${btnPrimary} ml-auto shrink-0`}>
                {t('xray.nav.toResult')}
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </aside>
      </div>
    );
  } else {
    body = (
      <div key="result" className="jv-step flex min-h-0 flex-1">
        <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-bg">
          <div className="flex h-11 shrink-0 items-center gap-3 border-b border-line px-3">
            <div role="tablist" className="seg">
              <button type="button" role="tab" data-testid="xray-result-fold" aria-selected={resultView === 'fold'} onClick={() => setResultView('fold')}>
                {t('xray.result.tabs.fold')}
              </button>
              <button type="button" role="tab" data-testid="xray-result-blend" aria-selected={resultView === 'blend'} onClick={() => setResultView('blend')}>
                {t('xray.result.tabs.blend')}
              </button>
            </div>
            <span className="ml-auto text-[13px] text-fg-3 max-lg:hidden">{t(`xray.result.tabHint.${resultView}`)}</span>
          </div>
          <div className="relative min-h-0 flex-1">
            {resultView === 'fold' ? (
              <ArchFoldView url={entry.url} width={entry.meta.width} height={entry.meta.height} />
            ) : (
              <XrayBlendView />
            )}
          </div>
        </main>
        <aside className="flex w-[340px] shrink-0 flex-col border-l border-line bg-gradient-to-b from-panel-2 to-panel" data-testid="xray-side-panel">
          <div className="jv-scroll flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
            <div>
              <h2 className="text-gradient text-[20px] font-semibold tracking-[-0.02em]">{t('xray.result.title')}</h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-fg-2">{t('xray.result.body')}</p>
            </div>
            {/* one 3D canvas at a time: in "X-ray ↔ 3D" the model is in the main view */}
            {resultView === 'fold' && (
              <div className="h-[220px] shrink-0 overflow-hidden rounded-xl border border-line shadow-[0_12px_32px_-16px_rgba(0,0,0,0.8)]">
                <ScenePreview />
              </div>
            )}
            <section>
              <h3 className="label mb-2">{t('xray.result.marked')}</h3>
              <MarkSummary />
              <p className="mt-2 text-[12px] text-fg-3">{t('xray.result.rest', { n: counts.present })}</p>
            </section>
          </div>
          <div className="flex shrink-0 flex-col gap-2 border-t border-line px-4 py-3">
            <button
              type="button"
              data-testid="xray-open-workspace"
              onClick={() => finish('/workspace')}
              disabled={!!pending}
              className="btn btn-primary btn-lg w-full"
            >
              {pending === '/workspace' && <Loader2 size={15} className="animate-spin" />}
              {t('xray.result.openWorkspace')}
              <ArrowRight size={15} className="jv-arrow" aria-hidden />
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={() => go('annotate')} className="btn shrink-0">
                <ArrowLeft size={14} />
                {t('xray.nav.back')}
              </button>
              <button
                type="button"
                data-testid="xray-patient-view"
                onClick={() => finish('/patient')}
                disabled={!!pending}
                className="btn flex-1"
              >
                {pending === '/patient' && <Loader2 size={14} className="animate-spin" />}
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
