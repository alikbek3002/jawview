import type { XrayImageMeta } from '@/types/xray';

/**
 * The current 2D X-ray, held in memory only: never uploaded, never written to
 * localStorage / IndexedDB. `clear()` revokes the object URL and closes the bitmap.
 */

export const MAX_XRAY_BYTES = 30 * 1024 * 1024;
const IMAGE_EXT = /\.(png|jpe?g|webp)$/i;
const IMAGE_MIME = /^image\/(png|jpeg|webp)$/;
const DICOM = /\.(dcm|dicom)$/i;

export type XrayFileErrorCode = 'too-large' | 'dicom-not-supported' | 'unsupported-type' | 'decode-failed';

export class XrayFileError extends Error {
  code: XrayFileErrorCode;
  constructor(code: XrayFileErrorCode) {
    super(code);
    this.code = code;
  }
}

export function isXrayImageFile(f: { name: string; type?: string }): boolean {
  return IMAGE_EXT.test(f.name) || IMAGE_MIME.test(f.type ?? '');
}

export function validateXrayFile(f: { name: string; type?: string; size: number }): XrayFileErrorCode | null {
  if (DICOM.test(f.name) || f.type === 'application/dicom') return 'dicom-not-supported';
  if (!isXrayImageFile(f)) return 'unsupported-type';
  if (f.size > MAX_XRAY_BYTES) return 'too-large';
  return null;
}

export interface XraySessionEntry {
  file: File;
  url: string;
  bitmap: ImageBitmap | null;
  meta: XrayImageMeta;
  /** increases on every set(); lets the editor detect a new image */
  version: number;
}

let current: XraySessionEntry | null = null;
let version = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const xraySession = {
  async set(file: File, opts: { isSynthetic?: boolean } = {}): Promise<XraySessionEntry> {
    const err = validateXrayFile(file);
    if (err) throw new XrayFileError(err);
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(file);
    } catch {
      throw new XrayFileError('decode-failed');
    }
    xraySession.clear(false);
    const url = URL.createObjectURL(file);
    current = {
      file,
      url,
      bitmap,
      meta: { fileName: file.name, width: bitmap.width, height: bitmap.height, isSynthetic: !!opts.isSynthetic, loadedAt: new Date().toISOString() },
      version: ++version,
    };
    emit();
    return current;
  },
  get(): XraySessionEntry | null {
    return current;
  },
  clear(notify = true) {
    if (current) {
      URL.revokeObjectURL(current.url);
      current.bitmap?.close();
      current = null;
    }
    if (notify) emit();
  },
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
};
