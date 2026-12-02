import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Loader2, Upload } from 'lucide-react';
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
    <div className="jv-scroll flex h-full items-start justify-center overflow-y-auto px-6 py-12">
      <div className="w-full max-w-[760px]">
        <h1 className="text-[22px] font-semibold text-fg">{t('xray.load.title')}</h1>
        <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-fg-2">{t('xray.load.lead')}</p>

        <div className="mt-6 grid gap-4 md:grid-cols-[1fr_240px]">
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
            className={`flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-6 py-10 text-center transition-colors ${
              dragging ? 'border-accent bg-accent-strong/10' : 'border-line-strong bg-panel'
            }`}
          >
            {busy ? <Loader2 size={20} className="animate-spin text-fg-3" /> : <Upload size={20} className="text-fg-3" aria-hidden />}
            <p className="mt-1 text-[15px] text-fg">{t('xray.load.drop')}</p>
            <p className="text-[13px] text-fg-3">{t('xray.load.formats', { size: MAX_MB })}</p>
            <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className="btn btn-primary btn-lg mt-3">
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
          <div className="card flex flex-col gap-3 p-4">
            <p className="text-[14px] font-medium text-fg">{t('xray.load.sampleTitle')}</p>
            <p className="text-[13px] leading-relaxed text-fg-2">{t('xray.load.sampleText')}</p>
            <button type="button" data-testid="xray-use-sample" disabled={busy} onClick={() => void sample()} className="btn mt-auto w-full">
              {t('xray.load.sample')}
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" data-testid="xray-error" className="mt-4 flex items-start gap-2 rounded-md border border-error/50 px-3 py-2 text-[13px] text-error">
            <AlertCircle size={15} className="mt-px shrink-0" />
            {t(`xray.errors.${error}`, { size: MAX_MB })}
          </p>
        )}

        <h2 className="mt-10 text-[16px] font-semibold text-fg">{t('xray.load.howTitle')}</h2>
        <ol className="mt-3 grid gap-4 md:grid-cols-3">
          {(['1', '2', '3'] as const).map((k) => (
            <li key={k} className="flex gap-3 text-[13px] leading-relaxed text-fg-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line-strong text-[12px] font-semibold text-fg">{k}</span>
              <span>{t(`xray.load.how.${k}`)}</span>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-[13px] leading-relaxed text-fg-3">{t('xray.load.privacy')}</p>
      </div>
    </div>
  );
}
