import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2, Undo2 } from 'lucide-react';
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

  return (
    <div className="flex shrink-0 flex-col gap-2 border-t border-line bg-gradient-to-b from-panel-2 to-panel px-4 py-3" data-testid="xray-brush-bar">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13px] text-fg-2">{t('xray.annotate.brushLabel')}</span>
        <div className="seg" role="group" aria-label={t('xray.annotate.brushLabel')}>
          {BRUSHES.map((b, i) => (
            <button
              key={b}
              type="button"
              data-testid={`xray-status-${b}`}
              aria-pressed={brush === b}
              aria-keyshortcuts={String(i + 1)}
              title={`${t(`xray.status.${b}`)} (${i + 1})`}
              onClick={() => setBrush(b)}
              className="flex items-center gap-1.5"
            >
              <span className={`h-2.5 w-2.5 rounded-full ${STATUS_DOT[b]}`} aria-hidden />
              {t(`xray.status.${b}`)}
              {b !== 'present' && counts[b] > 0 && <span className="text-fg-3 tabular-nums">{counts[b]}</span>}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          {isSynthetic && (
            <button
              type="button"
              data-testid="xray-fill-sample"
              onClick={() => applyStatuses(sampleEstimate())}
              title={t('xray.annotate.sampleHint')}
              className="btn btn-sm"
            >
              {t('xray.annotate.fillSample')}
            </button>
          )}
          <button
            type="button"
            data-testid="xray-undo"
            disabled={!canUndo}
            onClick={undo}
            aria-keyshortcuts="Control+Z"
            title="Ctrl+Z"
            className="btn btn-sm"
          >
            <Undo2 size={14} />
            {t('xray.annotate.undo')}
          </button>
        </div>
      </div>
      <p className="text-[12px] text-fg-3" data-testid="xray-annotate-summary">
        {t('xray.annotate.summary', { marked, rest: counts.present })} {t('xray.annotate.howto')}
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
    const id = window.setTimeout(() => setShown(null), 5000);
    return () => window.clearTimeout(id);
  }, [last]);
  if (!shown) return null;
  return (
    <div
      role="status"
      data-testid="xray-change-toast"
      className="glass jv-pop pointer-events-none absolute top-3 left-3 z-10 rounded-xl px-3.5 py-2.5"
    >
      <p className="text-[14px] font-semibold text-fg">
        {shown.fdi} → {t(`xray.status.${shown.status}`).toLowerCase()}
      </p>
      <p className="text-[12px] text-fg-3">{t('xray.toast.body')}</p>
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
      <p className="rounded-[10px] border border-dashed border-line-strong bg-white/[0.015] px-3.5 py-3 text-[13px] leading-snug text-fg-3" data-testid="xray-no-tooth">
        {t('xray.annotate.noToothHint')}
      </p>
    );

  return (
    <div data-testid="xray-tooth-editor" className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <h3 className="jv-pop text-[16px] font-semibold tracking-[-0.01em] text-fg" key={selected}>{t('xray.annotate.toothTitle', { fdi: selected })}</h3>
        <span className="text-[12px] text-fg-3">{t(`xray.origin.${tooth.origin}`)}</span>
        <div className="seg ml-auto" role="group" aria-label={t('xray.annotate.brush')}>
          {BRUSHES.map((s) => (
            <button key={s} type="button" aria-pressed={tooth.status === s} onClick={() => setToothStatus(tooth.fdi, s)}>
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
      <h3 className="label mb-1">{t('xray.params.title')}</h3>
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
      {modelCount > 0 && <p className="mt-1 text-[12px] text-accent">{t('xray.origin.modelCount', { n: modelCount })}</p>}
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
          className="btn btn-sm"
        >
          {running && <Loader2 size={14} className="animate-spin" />}
          {t('xray.neural.detect')}
        </button>
      ) : (
        <button
          type="button"
          data-testid="xray-neural-chip"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="btn btn-ghost btn-sm shrink-0 px-2"
        >
          {t('xray.neural.chip')}
        </button>
      )}
      {result && <span className={`text-[12px] ${result === 'ok' ? 'text-fg-2' : 'text-warn'}`}>{t(`xray.neural.result.${result}`)}</span>}
      {open && unavailable && (
        <div
          role="dialog"
          data-testid="xray-neural-reason"
          className="glass jv-pop absolute bottom-full left-0 z-30 mb-2 w-[320px] origin-bottom-left rounded-xl p-3.5 text-[13px] leading-snug text-fg-2"
        >
          <p className="font-semibold text-fg">{t('xray.neural.title')}</p>
          <p className="mt-1">{t(unavailable, { defaultValue: t('xray.neural.fallbackUnavailable') })}</p>
          <p className="mt-1">{t('xray.neural.yours')}</p>
          <p className="mt-1 text-fg-3">{t('xray.neural.note')}</p>
        </div>
      )}
    </div>
  );
}
