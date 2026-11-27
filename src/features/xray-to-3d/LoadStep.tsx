import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, FlaskConical, Loader2, ShieldCheck, Upload } from 'lucide-react';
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
    <div className="jv-scroll flex h-full items-start justify-center overflow-y-auto px-4 py-8">
      <div className="w-full max-w-[720px]">
        <h1 className="text-[18px] font-semibold text-fg">{t('xray.load.title')}</h1>
        <p className="mt-1 text-[13px] leading-relaxed text-fg-2">{t('xray.load.lead')}</p>

        <div className="mt-4 grid gap-3 md:grid-cols-[1fr_220px]">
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
            className={`flex flex-col items-center gap-2 rounded-md border border-dashed px-4 py-8 text-center ${
              dragging ? 'border-accent bg-accent/5' : 'border-line bg-panel'
            }`}
          >
            {busy ? <Loader2 size={18} className="animate-spin text-accent" /> : <Upload size={18} className="text-fg-3" />}
            <p className="text-[13px] text-fg">{t('xray.load.drop')}</p>
            <p className="text-[11px] text-fg-3">{t('xray.load.formats', { size: MAX_MB })}</p>
            <button
              type="button"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
              className="mt-1 h-8 rounded-sm bg-accent px-4 text-[12px] font-medium text-bg hover:opacity-90 disabled:opacity-40"
            >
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
          <div className="flex flex-col gap-2 rounded-md border border-line bg-panel p-3">
            <FlaskConical size={16} className="text-fg-3" />
            <p className="text-[12px] leading-snug text-fg-2">{t('xray.load.sampleText')}</p>
            <button
              type="button"
              data-testid="xray-use-sample"
              disabled={busy}
              onClick={() => void sample()}
              className="mt-auto h-8 rounded-sm border border-line px-3 text-[12px] text-fg hover:bg-panel-hover disabled:opacity-40"
            >
              {t('xray.load.sample')}
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" data-testid="xray-error" className="mt-3 flex items-start gap-1.5 rounded-sm border border-error/40 bg-error/10 px-2 py-1.5 text-[12px] text-error">
            <AlertCircle size={13} className="mt-px shrink-0" />
            {t(`xray.errors.${error}`, { size: MAX_MB })}
          </p>
        )}

        <ol className="mt-5 grid gap-2 text-[12px] text-fg-2 md:grid-cols-3">
          {(['1', '2', '3'] as const).map((k) => (
            <li key={k} className="rounded-sm border border-line px-3 py-2">
              <span className="mr-1.5 font-mono text-fg-3">{k}</span>
              {t(`xray.load.how.${k}`)}
            </li>
          ))}
        </ol>
        <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-snug text-fg-3">
          <ShieldCheck size={13} className="mt-px shrink-0 text-accent" />
          {t('xray.load.privacy')}
        </p>
      </div>
    </div>
  );
}
