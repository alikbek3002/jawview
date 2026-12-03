import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

/**
 * Locales: en (default, international demo), ru, kg.
 * Each feature owns its own namespace file to avoid edit conflicts:
 *   common, landing, pages, workspace, viewer, ai, import, patient
 * All namespaces are merged into the single "translation" namespace, so keys
 * are used as `t('workspace.topbar.import')` (top-level key = file name).
 * Language: detected from the system (Electron passes the OS language through preload,
 * the browser has navigator.languages): ru → Russian, ky → Kyrgyz, anything else → English.
 * An explicit choice in Settings is persisted in localStorage (no medical data there);
 * "As in the system" removes it again.
 */

export const LANGUAGES = [
  { code: 'en', label: 'EN' },
  { code: 'ru', label: 'RU' },
  { code: 'kg', label: 'KG' },
] as const;
export type LanguageCode = (typeof LANGUAGES)[number]['code'];

const STORAGE_KEY = 'jawview.lang';

const modules = import.meta.glob<{ default: Record<string, unknown> }>('./locales/*/*.json', { eager: true });

function buildResources() {
  const res: Record<string, { translation: Record<string, unknown> }> = {};
  for (const [path, mod] of Object.entries(modules)) {
    const m = path.match(/locales\/(\w+)\/([\w-]+)\.json$/);
    if (!m) continue;
    const [, lang, ns] = m;
    res[lang] ??= { translation: {} };
    res[lang].translation[ns] = mod.default;
  }
  return res;
}

/** Map a BCP 47 tag to one of our languages: ru → ru, ky / kg → kg, everything else → en. */
export function languageFromTag(tag: string | undefined | null): LanguageCode {
  const base = (tag ?? '').toLowerCase().split(/[-_]/)[0];
  if (base === 'ru') return 'ru';
  if (base === 'ky' || base === 'kg') return 'kg';
  return 'en';
}

/** The system language: Electron's OS locale if present, else the browser's preferred languages. */
export function systemLanguage(): LanguageCode {
  const desktopLocale = (globalThis as unknown as { jawviewDesktop?: { locale?: string } }).jawviewDesktop?.locale;
  if (desktopLocale) return languageFromTag(desktopLocale);
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  const tags = nav?.languages?.length ? nav.languages : nav?.language ? [nav.language] : [];
  // the first supported language in the user's list wins (e.g. ["ky-KG", "ru-RU"] → kg)
  for (const tag of tags) {
    const base = tag.toLowerCase().split(/[-_]/)[0];
    if (base === 'ru' || base === 'ky' || base === 'kg' || base === 'en') return languageFromTag(tag);
  }
  return 'en';
}

/** The language explicitly chosen in Settings, or null when it follows the system. */
export function storedLanguage(): LanguageCode | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === 'en' || v === 'ru' || v === 'kg') return v;
  } catch {
    /* storage unavailable */
  }
  return null;
}

function initialLang(): LanguageCode {
  return storedLanguage() ?? systemLanguage();
}

function applyLang(code: LanguageCode) {
  void i18n.changeLanguage(code);
  if (typeof document !== 'undefined') document.documentElement.lang = code === 'kg' ? 'ky' : code;
}

/** Explicit choice (Settings): applied and remembered. `null` = follow the system language again. */
export function setLanguage(code: LanguageCode | null) {
  try {
    if (code) localStorage.setItem(STORAGE_KEY, code);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
  applyLang(code ?? systemLanguage());
}

void i18n.use(initReactI18next).init({
  resources: buildResources(),
  lng: initialLang(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
});
if (typeof document !== 'undefined') document.documentElement.lang = i18n.language === 'kg' ? 'ky' : i18n.language;

export default i18n;
