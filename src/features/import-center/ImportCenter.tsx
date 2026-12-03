import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, ArrowRight, CheckCircle2, FileBox, ImageIcon, Loader2, ShieldCheck, Upload, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { isXrayImageFile, XrayFileError, xraySession } from '@/services/xraySession';
import {
  MAX_MODEL_BYTES,
  ModelLoadError,
  loadModelFiles,
  validateModelFiles,
  type ModelLoadErrorCode,
} from '@/engines/geometry/modelLoader';
import { sceneRegistry } from '@/services/sceneRegistry';
import { useCaseStore } from '@/stores/caseStore';
import { useUiStore } from '@/stores/uiStore';

type Status = 'idle' | 'validating' | 'loading' | 'success' | 'error';

const MAX_MB = Math.round(MAX_MODEL_BYTES / 1024 / 1024);

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function ImportCenter() {
  const { t } = useTranslation();
  const open = useUiStore((s) => s.importOpen);
  const setOpen = useUiStore((s) => s.setImportOpen);
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<{ code: ModelLoadErrorCode | 'unknown'; detail?: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const busy = status === 'validating' || status === 'loading';
  const navigate = useNavigate();
  const imageFile = files.find((f) => isXrayImageFile(f)) ?? null;
  const [xrayError, setXrayError] = useState<string | null>(null);

  /** 2D image: not a 3D model, but it can seed an ESTIMATED 3D on the X-ray page. */
  const buildFromXray = async () => {
    if (!imageFile) return;
    setXrayError(null);
    try {
      await xraySession.set(imageFile);
      setOpen(false);
      navigate('/xray');
    } catch (e) {
      setXrayError(e instanceof XrayFileError ? e.code : 'decode-failed');
    }
  };

  const reset = () => {
    setFiles([]);
    setStatus('idle');
    setError(null);
  };

  const close = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setOpen(false);
  }, [setOpen]);

  // Reset when reopened
  useEffect(() => {
    if (open) {
      setFiles([]);
      setStatus('idle');
      setError(null);
      setTimeout(() => dialogRef.current?.querySelector<HTMLElement>('button, input')?.focus(), 0);
    }
  }, [open]);

  // Esc + simple focus trap
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      } else if (e.key === 'Tab' && dialogRef.current) {
        const els = [...dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input, [tabindex="0"]')].filter(
          (el) => el.offsetParent !== null || el === inputRef.current,
        );
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  const addFiles = (list: FileList | File[] | null) => {
    if (!list) return;
    const arr = Array.from(list);
    if (!arr.length) return;
    setFiles((prev) => {
      const names = new Set(arr.map((f) => f.name));
      return [...prev.filter((f) => !names.has(f.name)), ...arr];
    });
    setStatus('idle');
    setError(null);
  };

  const runImport = async () => {
    if (!files.length || busy) return;
    setError(null);
    setStatus('validating');
    const v = validateModelFiles(files);
    if (!v.ok) {
      setStatus('error');
      setError({ code: v.code, detail: v.detail });
      return;
    }
    const ac = new AbortController();
    abortRef.current = ac;
    setStatus('loading');
    try {
      const model = await loadModelFiles(files, ac.signal);
      if (ac.signal.aborted) {
        model.dispose();
        return;
      }
      sceneRegistry.setImported(model.root, model);
      model.meshes.forEach((obj, ref) => sceneRegistry.register(ref, obj));
      useCaseStore.getState().loadImportedCase(v.main.name, model.objects);
      setStatus('success');
      abortRef.current = null;
      setOpen(false);
    } catch (e) {
      abortRef.current = null;
      if (e instanceof ModelLoadError) {
        if (e.code === 'cancelled' && !open) return;
        setError({ code: e.code, detail: e.detail });
      } else if (e instanceof DOMException && e.name === 'AbortError') {
        setError({ code: 'cancelled' });
      } else {
        setError({ code: 'unknown', detail: e instanceof Error ? e.message : undefined });
      }
      setStatus('error');
    }
  };

  const cancel = () => {
    if (busy && abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
      setStatus('error');
      setError({ code: 'cancelled' });
      return;
    }
    close();
  };

  if (!open) return null;

  const statusIcon =
    status === 'validating' || status === 'loading' ? (
      <Loader2 size={13} className="animate-spin text-accent" />
    ) : status === 'success' ? (
      <CheckCircle2 size={13} className="text-accent" />
    ) : status === 'error' ? (
      <AlertCircle size={13} className="text-error" />
    ) : null;

  return (
    <div
      className="jv-fade fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) close();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-title"
        data-testid="import-modal"
        className="card jv-pop flex max-h-[90vh] w-full max-w-[580px] flex-col overflow-hidden rounded-[18px] shadow-[0_40px_120px_-30px_rgba(0,0,0,0.95)]"
      >
        <header className="flex items-start gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0 flex-1">
            <h2 id="import-title" className="text-[16px] font-semibold tracking-[-0.01em] text-fg">
              {t('import.title')}
            </h2>
            <p className="mt-0.5 flex items-start gap-1.5 text-[12px] text-fg-2">
              <ShieldCheck size={13} className="mt-px shrink-0 text-accent" />
              {t('import.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label={t('common.close')}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-fg-3 transition-colors hover:bg-white/[0.06] hover:text-fg active:scale-[0.94]"
          >
            <X size={14} />
          </button>
        </header>

        <div className="jv-scroll flex flex-col gap-3 overflow-y-auto px-5 py-4">
          <div
            data-testid="import-dropzone"
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              addFiles(e.dataTransfer.files);
            }}
            className={`flex flex-col items-center gap-2 rounded-[14px] border border-dashed px-4 py-7 text-center transition-[background-color,border-color,box-shadow] duration-200 ${
              dragging
                ? 'border-accent bg-accent-strong/10 shadow-[0_0_0_4px_rgba(61,126,255,0.12)]'
                : 'border-line-strong bg-[radial-gradient(70%_90%_at_50%_0%,rgba(90,140,230,0.08),transparent_70%)]'
            }`}
          >
            <Upload size={20} strokeWidth={1.75} className="text-accent" />
            <p className="text-[13px] text-fg">{t('import.drop')}</p>
            <p className="text-[12px] text-fg-3">{t('import.or')}</p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className="h-7 rounded-sm border border-line px-3 text-[12px] text-fg hover:bg-panel-hover disabled:opacity-40"
            >
              {t('import.browse')}
            </button>
            <input
              ref={inputRef}
              type="file"
              multiple
              data-testid="import-input"
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </div>

          <section>
            <h3 className="mb-1 label">{t('import.formats')}</h3>
            <ul className="space-y-0.5 text-[12px] text-fg-2">
              <li>{t('import.formatGlb')}</li>
              <li>{t('import.formatGltf')}</li>
              <li>{t('import.formatStl')}</li>
              <li className="text-fg-3">{t('import.dicomFuture')}</li>
              <li className="text-fg-3">{t('import.maxSize', { size: MAX_MB })}</li>
            </ul>
          </section>

          <section>
            <div className="mb-1 flex items-center">
              <h3 className="label">{t('import.files')}</h3>
              {files.length > 0 && !busy && (
                <button type="button" onClick={reset} className="ml-auto text-[12px] text-fg-3 hover:text-fg">
                  {t('import.clear')}
                </button>
              )}
            </div>
            <ul className="divide-y divide-line rounded-sm border border-line" data-testid="import-file-list">
              {files.length === 0 && <li className="px-2 py-2 text-[12px] text-fg-3">{t('import.noFiles')}</li>}
              {files.map((f) => (
                <li key={f.name} className="flex items-center gap-2 px-2 py-1.5 text-[12px]">
                  <FileBox size={13} className="shrink-0 text-fg-3" />
                  <span className="min-w-0 flex-1 truncate text-fg" title={f.name}>
                    {f.name}
                  </span>
                  <span className="text-[12px] text-fg-3 tabular-nums">{formatBytes(f.size)}</span>
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={`${t('import.remove')} ${f.name}`}
                    onClick={() => setFiles((p) => p.filter((x) => x !== f))}
                    className="flex h-5 w-5 items-center justify-center rounded-sm text-fg-3 hover:text-fg disabled:opacity-30"
                  >
                    <X size={11} />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <p className="text-[12px] text-fg-3">{t('import.warning')}</p>

          {imageFile && (
            <div className="rounded-md border border-line-strong px-3 py-3" data-testid="import-xray-box">
              <p className="flex items-start gap-1.5 text-[12px] text-fg-2">
                <ImageIcon size={13} className="mt-px shrink-0 text-fg-3" />
                {t('import.xray.notModel')}
              </p>
              <button
                type="button"
                data-testid="import-build-xray"
                onClick={() => void buildFromXray()}
                className="btn btn-primary btn-sm mt-2"
              >
                {t('import.xray.action')}
                <ArrowRight size={12} />
              </button>
              <p className="mt-1.5 text-[12px] leading-snug text-fg-3">{t('import.xray.hint')}</p>
              {xrayError && (
                <p role="alert" className="mt-1.5 text-[12px] text-error">
                  {t(`xray.errors.${xrayError}`, { size: 30 })}
                </p>
              )}
            </div>
          )}

          {error && (
            <p role="alert" data-testid="import-error" className="flex items-start gap-1.5 rounded-sm border border-error/40 bg-error/10 px-2 py-1.5 text-[12px] text-error">
              <AlertCircle size={13} className="mt-px shrink-0" />
              <span>
                {t(`import.errors.${error.code}`, { size: MAX_MB })}
                {error.detail && error.code !== 'cancelled' && <span className="block text-[12px] opacity-75">{error.detail}</span>}
              </span>
            </p>
          )}
        </div>

        <footer className="flex items-center gap-2 border-t border-line px-4 py-2.5">
          <span className="flex items-center gap-1.5 text-[12px] text-fg-2" data-testid="import-status" data-status={status}>
            {statusIcon}
            {t(`import.status.${status}`)}
          </span>
          <button
            type="button"
            data-testid="import-cancel"
            onClick={cancel}
            className="ml-auto h-8 rounded-sm border border-line px-3 text-[12px] text-fg-2 hover:bg-panel-hover hover:text-fg"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            data-testid="import-open"
            onClick={() => void runImport()}
            disabled={!files.length || busy}
            className="btn btn-primary"
          >
            {t('common.open')}
          </button>
        </footer>
      </div>
    </div>
  );
}

export default ImportCenter;
