import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, ImageUp, Loader2, Lock, Sparkles } from 'lucide-react';
import { MAX_XRAY_BYTES, XrayFileError, xraySession, type XrayFileErrorCode } from '@/services/xraySession';
import { generateSyntheticPanoramic, SAMPLE_CALIBRATION } from '@/engines/xray/syntheticPanoramic';
import { useXrayEditor } from './xrayEditorStore';

const MAX_MB = Math.round(MAX_XRAY_BYTES / 1024 / 1024);

/** Loads the synthetic sample into the session and starts the editor. */
export async function startWithSample() {
  const file = await generateSyntheticPanoramic();
  const entry = await xraySession.set(file, { isSynthetic: true });
  useXrayEditor.getState().begin(entry.version, SAMPLE_CALIBRATION);
  return entry;
}

export function LoadStep() {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<XrayFileErrorCode | 'unknown' | null>(null);

  const load = async (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    setBusy(true);
    setError(null);
    try {
      const entry = await xraySession.set(f);
      useXrayEditor.getState().begin(entry.version);
    } catch (e) {
      setError(e instanceof XrayFileError ? e.code : 'unknown');
    } finally {
      setBusy(false);
    }
  };

  const sample = async () => {
    setBusy(true);
    setError(null);
    try {
      await startWithSample();
    } catch {
      setError('unknown');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="jv-scroll relative flex h-full items-start justify-center overflow-y-auto px-6 py-14">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[460px] bg-[radial-gradient(55%_100%_at_50%_0%,rgba(70,120,210,0.16),transparent_70%)]"
      />
      <div className="jv-stagger relative w-full max-w-[800px]">
        <h1 className="text-gradient text-[30px] leading-[1.15] font-semibold tracking-[-0.03em]">{t('xray.load.title')}</h1>
        <p className="mt-2.5 max-w-2xl text-[14.5px] leading-relaxed text-fg-2" style={{ ['--i' as string]: 1 }}>
          {t('xray.load.lead')}
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-[1fr_250px]" style={{ ['--i' as string]: 2 }}>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void load(e.dataTransfer.files);
            }}
            data-testid="xray-dropzone"
            data-dragging={dragging}
            className="jv-dropzone flex flex-col items-center justify-center gap-2 rounded-[16px] px-6 py-12 text-center"
          >
            <svg className="jv-dash" aria-hidden>
              <rect x="0.75" y="0.75" rx="15.5" fill="none" style={{ width: 'calc(100% - 1.5px)', height: 'calc(100% - 1.5px)' }} />
            </svg>
            <span className="jv-drop-icon flex h-12 w-12 items-center justify-center rounded-[14px] border border-line-strong bg-gradient-to-b from-white/10 to-white/[0.02] text-accent shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_8px_24px_-8px_rgba(61,126,255,0.5)]">
              {busy ? <Loader2 size={22} className="animate-spin" /> : <ImageUp size={22} strokeWidth={1.75} aria-hidden />}
            </span>
            <p className="mt-2 text-[16px] font-medium text-fg">{t('xray.load.drop')}</p>
            <p className="text-[13px] text-fg-3">{t('xray.load.formats', { size: MAX_MB })}</p>
            <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className="btn btn-primary btn-lg mt-4">
              {t('xray.load.browse')}
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              data-testid="xray-input"
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                void load(e.target.files);
                e.target.value = '';
              }}
            />
          </div>
          <div className="card flex flex-col gap-3 p-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-line-strong bg-white/[0.04] text-accent-2">
              <Sparkles size={17} strokeWidth={1.75} aria-hidden />
            </span>
            <p className="text-[14.5px] font-medium text-fg">{t('xray.load.sampleTitle')}</p>
            <p className="text-[13px] leading-relaxed text-fg-2">{t('xray.load.sampleText')}</p>
            <button type="button" data-testid="xray-use-sample" disabled={busy} onClick={() => void sample()} className="btn mt-auto w-full">
              {t('xray.load.sample')}
            </button>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            data-testid="xray-error"
            className="jv-pop mt-4 flex items-start gap-2 rounded-[10px] border border-error/40 bg-error/[0.06] px-3.5 py-2.5 text-[13px] text-error"
          >
            <AlertCircle size={15} className="mt-px shrink-0" />
            {t(`xray.errors.${error}`, { size: MAX_MB })}
          </p>
        )}

        <h2 className="mt-12 text-[17px] font-semibold text-fg" style={{ ['--i' as string]: 3 }}>
          {t('xray.load.howTitle')}
        </h2>
        <ol className="mt-4 grid gap-3 md:grid-cols-3" style={{ ['--i' as string]: 4 }}>
          {(['1', '2', '3'] as const).map((k) => (
            <li key={k} className="card flex flex-col gap-3 p-4 text-[13px] leading-relaxed text-fg-2">
              <span className="step-dot">{k}</span>
              <span>{t(`xray.load.how.${k}`)}</span>
            </li>
          ))}
        </ol>
        <p className="mt-8 flex items-start gap-2 text-[13px] leading-relaxed text-fg-3" style={{ ['--i' as string]: 5 }}>
          <Lock size={14} strokeWidth={1.75} className="mt-[3px] shrink-0" aria-hidden />
          {t('xray.load.privacy')}
        </p>
      </div>
    </div>
  );
}
