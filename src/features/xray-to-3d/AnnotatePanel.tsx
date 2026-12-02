import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BrainCircuit, Loader2, Undo2, Wand2 } from 'lucide-react';
import type { ToothStatus } from '@/types/xray';
import { ESTIMATE_LIMITS } from '@/data/defaultEstimate';
import { statusCounts } from '@/engines/xray/calibration';
import { NeuralOnnxProvider } from '@/engines/xray/NeuralOnnxProvider';
import { sampleEstimate } from '@/engines/xray/syntheticPanoramic';
import { xraySession } from '@/services/xraySession';
import { BRUSHES, useXrayEditor, type GlobalParam } from './xrayEditorStore';
import { STATUS_DOT } from './XrayImageView';
import { WordSlider, degFmt, mulFmt } from './WordSlider';

const ARCH_WORDS: Record<GlobalParam, string> = {
  archWidth: 'width',
  archDepth: 'depth',
  boneHeight: 'bone',
};

/** Brush palette under the image: keys 1–4, undo (Ctrl+Z), one-line hint. */
export function BrushBar({ isSynthetic }: { isSynthetic: boolean }) {
  const { t } = useTranslation();
  const brush = useXrayEditor((s) => s.brush);
  const setBrush = useXrayEditor((s) => s.setBrush);
  const undo = useXrayEditor((s) => s.undo);
  const canUndo = useXrayEditor((s) => s.past.length > 0);
  const params = useXrayEditor((s) => s.params);
  const applyStatuses = useXrayEditor((s) => s.applyStatuses);
  const counts = statusCounts(params);
  const marked = counts.missing + counts.implant + counts.crown;

  const tone: Record<ToothStatus, string> = {
    present: 'border-fg-3 bg-fg/10',
    missing: 'border-error bg-error/15',
    implant: 'border-accent-2 bg-accent-2/15',
    crown: 'border-warn bg-warn/15',
  };

  return (
    <div className="flex shrink-0 flex-col gap-1.5 border-t border-line bg-panel px-3 py-2" data-testid="xray-brush-bar">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[12px] text-fg-3">{t('xray.annotate.brushLabel')}</span>
        {BRUSHES.map((b, i) => (
          <button
            key={b}
            type="button"
            data-testid={`xray-status-${b}`}
            aria-pressed={brush === b}
            aria-keyshortcuts={String(i + 1)}
            onClick={() => setBrush(b)}
            className={`flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[13px] transition-colors ${
              brush === b ? `${tone[b]} text-fg` : 'border-line text-fg-2 hover:bg-panel-hover hover:text-fg'
            }`}
          >
            <kbd className="rounded-[3px] border border-line bg-bg px-1 font-mono text-[10px] text-fg-3">{i + 1}</kbd>
            <span className={`h-2.5 w-2.5 rounded-[2px] ${STATUS_DOT[b]}`} aria-hidden />
            {t(`xray.status.${b}`)}
            {b !== 'present' && <span className="font-mono text-[11px] text-fg-3 tabular-nums">{counts[b]}</span>}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-1.5">
          {isSynthetic && (
            <button
              type="button"
              data-testid="xray-fill-sample"
              onClick={() => applyStatuses(sampleEstimate())}
              title={t('xray.annotate.sampleHint')}
              className="flex h-8 items-center gap-1.5 rounded-md border border-line px-2.5 text-[12.5px] text-fg-2 hover:bg-panel-hover hover:text-fg"
            >
              <Wand2 size={13} />
              <span className="hidden xl:inline">{t('xray.annotate.fillSample')}</span>
            </button>
          )}
          <button
            type="button"
            data-testid="xray-undo"
            disabled={!canUndo}
            onClick={undo}
            aria-keyshortcuts="Control+Z"
            className="flex h-8 items-center gap-1.5 rounded-md border border-line px-2.5 text-[12.5px] text-fg-2 hover:bg-panel-hover hover:text-fg disabled:opacity-40"
          >
            <Undo2 size={13} />
            {t('xray.annotate.undo')}
            <kbd className="rounded-[3px] border border-line bg-bg px-1 font-mono text-[10px] text-fg-3">Ctrl Z</kbd>
          </button>
        </div>
      </div>
      <p className="text-[12px] text-fg-3" data-testid="xray-annotate-summary">
        {t('xray.annotate.summary', { marked, rest: counts.present })} · {t('xray.annotate.howto')}
        {isSynthetic && <span className="text-fg-2"> · {t('xray.annotate.sampleHint')}</span>}
      </p>
    </div>
  );
}

/** Keys 1–4 pick a brush, Ctrl/Cmd+Z undoes. Inactive while typing in a field. */
export function useAnnotateShortcuts(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) {
        if (!(el instanceof HTMLInputElement && el.type === 'range')) return;
      }
      const ed = useXrayEditor.getState();
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        ed.undo();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= BRUSHES.length) ed.setBrush(BRUSHES[n - 1]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);
}

/** "46 → implant · 3D updated · camera turned to the tooth" — shown for a few seconds after a click. */
export function ChangeToast() {
  const { t } = useTranslation();
  const last = useXrayEditor((s) => s.lastChange);
  const [shown, setShown] = useState<typeof last>(null);
  useEffect(() => {
    if (!last) return;
    setShown(last);
    const id = window.setTimeout(() => setShown(null), 3200);
    return () => window.clearTimeout(id);
  }, [last]);
  if (!shown) return null;
  return (
    <div
      role="status"
      data-testid="xray-change-toast"
      className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-md border border-l-2 border-line border-l-accent bg-bg/90 px-3 py-2 shadow-lg backdrop-blur"
    >
      <p className="text-[13px] font-semibold text-fg">
        {shown.fdi} → {t(`xray.status.${shown.status}`).toLowerCase()}
      </p>
      <p className="text-[12px] text-fg-2">{t('xray.toast.body')}</p>
    </div>
  );
}

/** Selected tooth: status + root / tilt in words. */
export function ToothEditor() {
  const { t } = useTranslation();
  const selected = useXrayEditor((s) => s.selectedFdi);
  const tooth = useXrayEditor((s) => (s.selectedFdi !== null ? s.params.teeth[s.selectedFdi] : null));
  const setToothStatus = useXrayEditor((s) => s.setToothStatus);
  const patchTooth = useXrayEditor((s) => s.patchTooth);

  if (!tooth || selected === null)
    return (
      <p className="text-[12px] leading-snug text-fg-3" data-testid="xray-no-tooth">
        {t('xray.annotate.noToothHint')}
      </p>
    );

  return (
    <div data-testid="xray-tooth-editor" className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <h3 className="text-[13px] font-semibold text-fg">{t('xray.annotate.toothTitle', { fdi: selected })}</h3>
        <span className={`text-[11px] ${tooth.origin === 'model' ? 'text-accent-2' : 'text-fg-3'}`}>
          {t(`xray.origin.${tooth.origin}`)}
        </span>
        <div className="ml-auto grid grid-cols-4 gap-1">
          {BRUSHES.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={tooth.status === s}
              onClick={() => setToothStatus(tooth.fdi, s)}
              className={`h-6 truncate rounded-sm border px-1.5 text-[11.5px] ${
                tooth.status === s ? 'border-accent bg-accent/10 text-fg' : 'border-line text-fg-3 hover:text-fg'
              }`}
            >
              {t(`xray.status.${s}`)}
            </button>
          ))}
        </div>
      </div>
      {tooth.status !== 'missing' && (
        <div className="grid grid-cols-2 gap-4">
          <WordSlider
            compact
            label={t('xray.params.rootScale')}
            value={tooth.rootScale}
            min={ESTIMATE_LIMITS.rootScale[0]}
            max={ESTIMATE_LIMITS.rootScale[1]}
            step={0.01}
            neutral={1}
            words={[t('xray.words.root.less'), t('xray.words.template'), t('xray.words.root.more')]}
            format={mulFmt}
            onChange={(v) => patchTooth(tooth.fdi, { rootScale: v })}
            testId="xray-root-scale"
          />
          <WordSlider
            compact
            label={t('xray.params.tilt')}
            value={tooth.tiltDeg}
            min={ESTIMATE_LIMITS.tiltDeg[0]}
            max={ESTIMATE_LIMITS.tiltDeg[1]}
            step={1}
            neutral={0}
            words={[t('xray.words.tilt.less'), t('xray.words.tilt.none'), t('xray.words.tilt.more')]}
            format={degFmt}
            onChange={(v) => patchTooth(tooth.fdi, { tiltDeg: v })}
            testId="xray-tilt"
          />
        </div>
      )}
    </div>
  );
}

/** Arch form and bone height in words. */
export function ArchControls() {
  const { t } = useTranslation();
  const params = useXrayEditor((s) => s.params);
  const setGlobal = useXrayEditor((s) => s.setGlobal);
  const modelCount = Object.values(params.teeth).filter((x) => x.origin === 'model').length;
  return (
    <div data-testid="xray-arch-controls">
      <h3 className="mb-0.5 text-[10.5px] font-semibold tracking-wider text-fg-3 uppercase">{t('xray.params.title')}</h3>
      <div className="grid grid-cols-3 gap-4">
        {(Object.keys(ARCH_WORDS) as GlobalParam[]).map((k) => (
          <WordSlider
            key={k}
            compact
            label={t(`xray.params.${k}`)}
            value={params[k]}
            min={ESTIMATE_LIMITS[k][0]}
            max={ESTIMATE_LIMITS[k][1]}
            step={0.01}
            neutral={1}
            words={[t(`xray.words.${ARCH_WORDS[k]}.less`), t('xray.words.template'), t(`xray.words.${ARCH_WORDS[k]}.more`)]}
            format={mulFmt}
            onChange={(v) => setGlobal(k, v)}
            testId={`xray-${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`}
          />
        ))}
      </div>
      {modelCount > 0 && <p className="mt-1 text-[11px] text-accent-2">{t('xray.origin.modelCount', { n: modelCount })}</p>}
    </div>
  );
}

/**
 * Neural auto-annotation as a small chip. When no trained model is installed it says
 * "in research" and explains on click — never a dead button in the middle of the flow,
 * never a fake detection.
 */
export function NeuralChip() {
  const { t } = useTranslation();
  const applyModel = useXrayEditor((s) => s.applyModel);
  const calib = useXrayEditor((s) => s.calib);
  const [provider] = useState(() => new NeuralOnnxProvider());
  const [unavailable, setUnavailable] = useState<string | null | undefined>(undefined);
  const [running, setRunning] = useState(false);
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<'ok' | 'notModel' | 'error' | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    provider
      .availability()
      .then((k) => alive && setUnavailable(k))
      .catch(() => alive && setUnavailable('neural.unavailable.error'));
    return () => {
      alive = false;
    };
  }, [provider]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const run = async () => {
    const img = xraySession.get()?.bitmap;
    if (!img) return;
    setRunning(true);
    setResult(null);
    try {
      const r = await provider.estimate(img, calib);
      if (r.isModelOutput) {
        applyModel(r.params);
        setResult('ok');
      } else setResult('notModel');
    } catch {
      setResult('error');
    } finally {
      setRunning(false);
    }
  };

  const available = unavailable === null;
  return (
    <div className="relative flex min-w-0 items-center gap-2" ref={ref}>
      {available ? (
        <button
          type="button"
          data-testid="xray-neural-detect"
          disabled={running}
          onClick={() => void run()}
          className="flex h-7 items-center gap-1.5 rounded-full border border-accent-2/50 px-2.5 text-[12px] text-fg hover:bg-panel-hover"
        >
          {running ? <Loader2 size={12} className="animate-spin" /> : <BrainCircuit size={12} />}
          {t('xray.neural.detect')}
        </button>
      ) : (
        <button
          type="button"
          data-testid="xray-neural-chip"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-line px-2.5 text-[12px] whitespace-nowrap text-fg-2 hover:bg-panel-hover hover:text-fg"
        >
          <BrainCircuit size={12} />
          {t('xray.neural.chip')}
        </button>
      )}
      <span className="hidden truncate text-[11.5px] text-fg-3 2xl:inline">{t('xray.neural.yours')}</span>
      {result && (
        <span className={`text-[11px] ${result === 'ok' ? 'text-accent-2' : 'text-warn'}`}>{t(`xray.neural.result.${result}`)}</span>
      )}
      {open && unavailable && (
        <div
          role="dialog"
          data-testid="xray-neural-reason"
          className="absolute bottom-full left-0 z-30 mb-2 w-[320px] rounded-md border border-line bg-panel p-3 text-[12px] leading-snug text-fg-2 shadow-xl"
        >
          <p className="font-medium text-fg">{t('xray.neural.title')}</p>
          <p className="mt-1">{t(unavailable, { defaultValue: t('xray.neural.fallbackUnavailable') })}</p>
          <p className="mt-1 text-fg-3">{t('xray.neural.note')}</p>
        </div>
      )}
    </div>
  );
}
