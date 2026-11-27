import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Box, Check, MonitorSmartphone, RotateCcw, TriangleAlert, X } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { TOOTH_STATUSES } from '@/engines/xray/calibration';
import { DEFAULT_CALIBRATION } from '@/engines/xray/calibration';
import { SAMPLE_CALIBRATION, sampleEstimate } from '@/engines/xray/syntheticPanoramic';
import { xraySession } from '@/services/xraySession';
import { useCaseStore } from '@/stores/caseStore';
import { useXrayEditor, XRAY_STEPS, type XrayStep } from '@/features/xray-to-3d/xrayEditorStore';
import { XrayImageView, STATUS_DOT } from '@/features/xray-to-3d/XrayImageView';
import { AnnotatePanel } from '@/features/xray-to-3d/AnnotatePanel';
import { LoadStep, startWithSample } from '@/features/xray-to-3d/LoadStep';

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

/** xraySession version the 3D case was created for */
let caseForVersion = -1;

/** Open (or refresh) the estimated case in the shared case store. */
function syncCase() {
  const entry = xraySession.get();
  const ed = useXrayEditor.getState();
  if (!entry) return;
  const cs = useCaseStore.getState();
  if (cs.currentCase?.sourceType === 'xray-estimate' && caseForVersion === entry.version) cs.updateEstimate(ed.params);
  else {
    cs.loadEstimatedCase(ed.params, entry.meta);
    caseForVersion = entry.version;
  }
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
      syncCase();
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

function DisclaimerBanner() {
  const { t } = useTranslation();
  return (
    <p
      data-testid="xray-disclaimer"
      className="flex shrink-0 items-center gap-1.5 border-b border-warn/30 bg-warn/5 px-3 py-1.5 text-[12px] text-warn"
    >
      <TriangleAlert size={13} className="shrink-0" aria-hidden />
      {t('xray.disclaimer')}
    </p>
  );
}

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
            {i > 0 && <span className="mx-1 h-px w-4 bg-line" aria-hidden />}
            <button
              type="button"
              data-testid={`xray-step-${s}`}
              aria-current={active ? 'step' : undefined}
              disabled={s !== 'load' && !hasImage}
              onClick={() => go(s)}
              className={`flex h-7 items-center gap-1.5 rounded-sm px-2 text-[12px] whitespace-nowrap disabled:opacity-35 ${
                active ? 'bg-accent/15 text-fg' : 'text-fg-2 hover:bg-panel-hover hover:text-fg'
              }`}
            >
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-full border font-mono text-[10px] ${
                  active ? 'border-accent text-accent' : done ? 'border-accent/60 bg-accent/20 text-accent' : 'border-line text-fg-3'
                }`}
              >
                {done ? <Check size={9} /> : i + 1}
              </span>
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
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-fg-3">
      {TOOTH_STATUSES.map((s) => (
        <span key={s} className="flex items-center gap-1">
          <span className={`h-2.5 w-2.5 rounded-[2px] ${STATUS_DOT[s]}`} />
          {t(`xray.status.${s}`)}
        </span>
      ))}
      <span className="flex items-center gap-1">
        <span className="text-accent-2">•</span>
        {t('xray.origin.modelLegend')}
      </span>
    </div>
  );
}

function PanelFooter({ children }: { children: React.ReactNode }) {
  return <div className="mt-auto flex shrink-0 items-center gap-2 border-t border-line px-3 py-2.5">{children}</div>;
}

const btnGhost =
  'flex h-8 items-center gap-1.5 rounded-sm border border-line px-3 text-[12px] text-fg-2 hover:bg-panel-hover hover:text-fg';
const btnPrimary = 'flex h-8 items-center gap-1.5 rounded-sm bg-accent px-3 text-[12px] font-medium text-bg hover:opacity-90';

function ScenePreview() {
  const { t } = useTranslation();
  return (
    <div className="relative h-full min-h-0 w-full overflow-hidden rounded-sm border border-line bg-bg-2" data-testid="xray-3d-preview">
      <Suspense fallback={<div className="h-full w-full bg-bg-2" />}>
        <JawScene variant="workspace" showSyntheticLabel={false} className="absolute inset-0 h-full w-full" />
      </Suspense>
      <p className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-1.5 rounded-sm border border-warn/40 bg-bg/75 px-2 py-1 text-[11px] text-warn">
        <TriangleAlert size={11} />
        {t('xray.result.label')}
      </p>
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
      if (!xraySession.get()) await startWithSample();
      syncCase();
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
        <div className="h-[340px] shrink-0">
          <ScenePreview />
        </div>
      ) : (
        <button type="button" data-testid="xray-use-sample" disabled={busy} onClick={() => void run()} className={`${btnPrimary} h-10 justify-center`}>
          {entry ? t('xray.phone.build') : t('xray.load.sample')}
        </button>
      )}
      <p className="flex items-start gap-1.5 text-[12px] text-fg-3">
        <MonitorSmartphone size={14} className="mt-px shrink-0" />
        {t('xray.phone.desktop')}
      </p>
    </div>
  );
}

export default function XrayPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const phone = useIsPhone();
  const entry = useXraySessionEntry();
  const step = useXrayEditor((s) => s.step);
  const sessionVersion = useXrayEditor((s) => s.sessionVersion);
  const setStep = useXrayEditor((s) => s.setStep);
  const setCalib = useXrayEditor((s) => s.setCalib);

  // A new image arrived (Import Center, or a reload lost the old one)
  useEffect(() => {
    const ed = useXrayEditor.getState();
    if (entry && entry.version !== sessionVersion) ed.begin(entry.version, entry.meta.isSynthetic ? SAMPLE_CALIBRATION : undefined, entry.meta.isSynthetic ? sampleEstimate() : undefined);
    else if (!entry && ed.step !== 'load') ed.reset();
  }, [entry, sessionVersion]);

  const live = !!entry && (step === 'annotate' || step === 'result');
  useLiveEstimateSync(live);

  const go = (s: XrayStep) => {
    if (s !== 'load' && !xraySession.get()) return;
    if (s === 'annotate' || s === 'result') syncCase();
    setStep(s);
  };

  const discard = () => {
    xraySession.clear();
    useXrayEditor.getState().reset();
  };

  const header = (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line bg-panel px-3">
      <Logo to="/dashboard" />
      <span className="h-5 w-px bg-line" aria-hidden />
      <span className="text-[13px] font-medium whitespace-nowrap text-fg">{t('xray.title')}</span>
      {!phone && (
        <div className="mx-auto">
          <Stepper step={step} hasImage={!!entry} go={go} />
        </div>
      )}
      <div className={`flex items-center gap-1 ${phone ? 'ml-auto' : ''}`}>
        {!phone && (
          <Link to="/workspace" className="flex h-8 items-center gap-1.5 rounded-sm px-2 text-[12px] text-fg-2 hover:bg-panel-hover hover:text-fg">
            <Box size={13} />
            <span className="hidden lg:inline">{t('xray.nav.workspace')}</span>
          </Link>
        )}
        <LanguageSwitcher />
      </div>
    </header>
  );

  if (phone) {
    return (
      <div className="fixed inset-0 flex flex-col bg-bg text-fg">
        {header}
        <DisclaimerBanner />
        <PhoneFlow />
      </div>
    );
  }

  const meta = entry?.meta;
  const imageMode = step === 'calibrate' ? 'calibrate' : 'annotate';

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-bg text-[13px] text-fg" data-testid="xray-page">
      {header}
      <DisclaimerBanner />
      {step === 'load' || !entry ? (
        <main className="min-h-0 flex-1">
          <LoadStep />
        </main>
      ) : (
        <div className="flex min-h-0 flex-1">
          <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-bg-2">
            <div className="flex h-9 shrink-0 items-center gap-2 border-b border-line px-3 text-[12px]">
              <span className="truncate text-fg-2" title={meta?.fileName}>
                {meta?.fileName}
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
            {step === 'result' ? (
              <div className="grid min-h-0 flex-1 grid-cols-2 gap-2 p-2">
                <div className="min-h-0 min-w-0">
                  <XrayImageView url={entry.url} width={entry.meta.width} height={entry.meta.height} mode="annotate" />
                </div>
                <ScenePreview />
              </div>
            ) : (
              <div className="min-h-0 flex-1 p-3">
                <XrayImageView url={entry.url} width={entry.meta.width} height={entry.meta.height} mode={imageMode} />
              </div>
            )}
          </main>

          <aside className="flex w-[320px] shrink-0 flex-col border-l border-line bg-panel" data-testid="xray-side-panel">
            <div className="jv-scroll min-h-0 flex-1 overflow-y-auto">
              {step === 'calibrate' && (
                <div className="px-3 py-3">
                  <h2 className="text-[13px] font-semibold text-fg">{t('xray.calibrate.title')}</h2>
                  <p className="mt-1 text-[12px] leading-relaxed text-fg-2">{t('xray.calibrate.body')}</p>
                  <ul className="mt-3 space-y-1.5 text-[12px] text-fg-2">
                    {(['left', 'right', 'occlusalY', 'upperApexY', 'lowerApexY'] as const).map((g) => (
                      <li key={g} className="flex gap-2">
                        <span className={`mt-1.5 h-px w-4 shrink-0 ${g === 'occlusalY' ? 'bg-warn' : 'bg-accent'}`} />
                        <span>
                          <span className="text-fg">{t(`xray.calibrate.guides.${g}`)}</span> — {t(`xray.calibrate.hints.${g}`)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => setCalib(meta?.isSynthetic ? SAMPLE_CALIBRATION : DEFAULT_CALIBRATION)}
                    className={`${btnGhost} mt-3`}
                  >
                    <RotateCcw size={12} />
                    {t('xray.calibrate.reset')}
                  </button>
                </div>
              )}
              {step === 'result' && (
                <div className="flex flex-col gap-2 border-b border-line px-3 py-3">
                  <h2 className="text-[13px] font-semibold text-fg">{t('xray.result.title')}</h2>
                  <p className="text-[12px] leading-relaxed text-fg-2">{t('xray.result.body')}</p>
                  <div className="flex gap-2">
                    <button type="button" data-testid="xray-open-workspace" onClick={() => navigate('/workspace')} className={`${btnPrimary} flex-1 justify-center`}>
                      {t('xray.result.openWorkspace')}
                    </button>
                    <button type="button" data-testid="xray-patient-view" onClick={() => navigate('/patient')} className={`${btnGhost} flex-1 justify-center`}>
                      {t('xray.result.patient')}
                    </button>
                  </div>
                </div>
              )}
              {(step === 'annotate' || step === 'result') && <AnnotatePanel />}
            </div>
            <PanelFooter>
              {step === 'calibrate' ? (
                <button type="button" onClick={discard} className={btnGhost}>
                  <X size={12} />
                  {t('xray.nav.discard')}
                </button>
              ) : (
                <button type="button" onClick={() => go(step === 'result' ? 'annotate' : 'calibrate')} className={btnGhost}>
                  <ArrowLeft size={12} />
                  {t('xray.nav.back')}
                </button>
              )}
              {step !== 'result' ? (
                <button type="button" data-testid="xray-next" onClick={() => go(step === 'calibrate' ? 'annotate' : 'result')} className={`${btnPrimary} ml-auto`}>
                  {step === 'calibrate' ? t('xray.nav.toAnnotate') : t('xray.nav.toResult')}
                  <ArrowRight size={12} />
                </button>
              ) : (
                <button type="button" onClick={() => navigate('/workspace')} className={`${btnPrimary} ml-auto`}>
                  {t('xray.result.openWorkspace')}
                  <ArrowRight size={12} />
                </button>
              )}
            </PanelFooter>
          </aside>
        </div>
      )}
    </div>
  );
}
