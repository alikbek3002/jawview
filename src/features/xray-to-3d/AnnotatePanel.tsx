import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BrainCircuit, Loader2, MousePointerClick } from 'lucide-react';
import type { ToothStatus } from '@/types/xray';
import { ESTIMATE_LIMITS } from '@/data/defaultEstimate';
import { TOOTH_STATUSES, statusCounts } from '@/engines/xray/calibration';
import { NeuralOnnxProvider } from '@/engines/xray/NeuralOnnxProvider';
import { xraySession } from '@/services/xraySession';
import { useXrayEditor, type GlobalParam } from './xrayEditorStore';
import { STATUS_DOT } from './XrayImageView';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-line px-3 py-3">
      <h3 className="mb-2 text-[10.5px] font-semibold tracking-wider text-fg-3 uppercase">{title}</h3>
      {children}
    </section>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
  testId,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
  testId?: string;
}) {
  return (
    <label className="block py-1">
      <span className="flex items-center text-[12px] text-fg-2">
        {label}
        <span className="ml-auto font-mono text-[11px] text-fg tabular-nums">{format(value)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        data-testid={testId}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full accent-[var(--jv-accent)]"
      />
    </label>
  );
}

const pctFmt = (v: number) => `×${v.toFixed(2)}`;
const GLOBALS: GlobalParam[] = ['archWidth', 'archDepth', 'boneHeight'];

function NeuralSection() {
  const { t } = useTranslation();
  const applyModel = useXrayEditor((s) => s.applyModel);
  const calib = useXrayEditor((s) => s.calib);
  const [provider] = useState(() => new NeuralOnnxProvider());
  const [unavailable, setUnavailable] = useState<string | null | undefined>(undefined);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<'ok' | 'notModel' | 'error' | null>(null);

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

  const disabled = unavailable !== null || running;
  return (
    <Section title={t('xray.neural.title')}>
      <button
        type="button"
        data-testid="xray-neural-detect"
        disabled={disabled}
        onClick={() => void run()}
        className="flex h-8 w-full items-center justify-center gap-1.5 rounded-sm border border-line text-[12px] text-fg hover:bg-panel-hover disabled:cursor-not-allowed disabled:opacity-45"
      >
        {running ? <Loader2 size={13} className="animate-spin" /> : <BrainCircuit size={13} />}
        {t('xray.neural.detect')}
      </button>
      {unavailable && (
        <p className="mt-1.5 text-[11px] leading-snug text-fg-3" data-testid="xray-neural-reason">
          {t(unavailable, { defaultValue: t('xray.neural.fallbackUnavailable') })}
        </p>
      )}
      {result && (
        <p className={`mt-1.5 text-[11px] leading-snug ${result === 'ok' ? 'text-accent-2' : 'text-warn'}`}>
          {t(`xray.neural.result.${result}`)}
        </p>
      )}
      <p className="mt-1.5 text-[11px] leading-snug text-fg-3">{t('xray.neural.note')}</p>
    </Section>
  );
}

export function AnnotatePanel() {
  const { t } = useTranslation();
  const params = useXrayEditor((s) => s.params);
  const selected = useXrayEditor((s) => s.selectedFdi);
  const brush = useXrayEditor((s) => s.brush);
  const setBrush = useXrayEditor((s) => s.setBrush);
  const setToothStatus = useXrayEditor((s) => s.setToothStatus);
  const patchTooth = useXrayEditor((s) => s.patchTooth);
  const setGlobal = useXrayEditor((s) => s.setGlobal);
  const counts = statusCounts(params);
  const tooth = selected !== null ? params.teeth[selected] : null;
  const modelCount = Object.values(params.teeth).filter((x) => x.origin === 'model').length;

  const brushBtn = (b: ToothStatus | null, testId: string, label: React.ReactNode) => (
    <button
      key={testId}
      type="button"
      data-testid={testId}
      aria-pressed={brush === b}
      onClick={() => setBrush(b)}
      className={`flex h-7 items-center gap-1.5 rounded-sm border px-2 text-[12px] ${
        brush === b ? 'border-accent bg-accent/15 text-fg' : 'border-line text-fg-2 hover:bg-panel-hover hover:text-fg'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col" data-testid="xray-annotate-panel">
      <Section title={t('xray.annotate.brush')}>
        <div className="flex flex-wrap gap-1">
          {brushBtn(null, 'xray-status-cycle', (
            <>
              <MousePointerClick size={12} />
              {t('xray.annotate.cycle')}
            </>
          ))}
          {TOOTH_STATUSES.map((s) =>
            brushBtn(s, `xray-status-${s}`, (
              <>
                <span className={`h-2.5 w-2.5 rounded-[2px] ${STATUS_DOT[s]}`} />
                {t(`xray.status.${s}`)}
                <span className="font-mono text-[10.5px] text-fg-3 tabular-nums">{counts[s]}</span>
              </>
            )),
          )}
        </div>
        <p className="mt-1.5 text-[11px] leading-snug text-fg-3">{brush ? t('xray.annotate.brushHint') : t('xray.annotate.cycleHint')}</p>
      </Section>

      <Section title={selected ? t('xray.annotate.toothTitle', { fdi: selected }) : t('xray.annotate.noTooth')}>
        {tooth ? (
          <div data-testid="xray-tooth-editor">
            <div className="mb-1 grid grid-cols-4 gap-1">
              {TOOTH_STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setToothStatus(tooth.fdi, s)}
                  className={`h-6 truncate rounded-sm border px-1 text-[11px] ${
                    tooth.status === s ? 'border-accent text-fg' : 'border-line text-fg-3 hover:text-fg'
                  }`}
                >
                  {t(`xray.status.${s}`)}
                </button>
              ))}
            </div>
            <Slider
              label={t('xray.params.rootScale')}
              value={tooth.rootScale}
              min={ESTIMATE_LIMITS.rootScale[0]}
              max={ESTIMATE_LIMITS.rootScale[1]}
              step={0.01}
              format={pctFmt}
              onChange={(v) => patchTooth(tooth.fdi, { rootScale: v })}
              testId="xray-root-scale"
            />
            <Slider
              label={t('xray.params.tilt')}
              value={tooth.tiltDeg}
              min={ESTIMATE_LIMITS.tiltDeg[0]}
              max={ESTIMATE_LIMITS.tiltDeg[1]}
              step={1}
              format={(v) => `${v > 0 ? '+' : ''}${v}°`}
              onChange={(v) => patchTooth(tooth.fdi, { tiltDeg: v })}
              testId="xray-tilt"
            />
            <p className="mt-1 text-[11px] text-fg-3">
              {t('xray.origin.label')}: <span className={tooth.origin === 'model' ? 'text-accent-2' : 'text-fg-2'}>{t(`xray.origin.${tooth.origin}`)}</span>
            </p>
          </div>
        ) : (
          <p className="text-[11px] text-fg-3">{t('xray.annotate.noToothHint')}</p>
        )}
      </Section>

      <Section title={t('xray.params.title')}>
        {GLOBALS.map((k) => (
          <Slider
            key={k}
            label={t(`xray.params.${k}`)}
            value={params[k]}
            min={ESTIMATE_LIMITS[k][0]}
            max={ESTIMATE_LIMITS[k][1]}
            step={0.01}
            format={pctFmt}
            onChange={(v) => setGlobal(k, v)}
            testId={`xray-${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`}
          />
        ))}
        {modelCount > 0 && <p className="mt-1 text-[11px] text-accent-2">{t('xray.origin.modelCount', { n: modelCount })}</p>}
      </Section>

      <NeuralSection />
    </div>
  );
}
