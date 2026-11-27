import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

/**
 * Locales: en (default, international demo), ru, kg.
 * Each feature owns its own namespace file to avoid edit conflicts:
 *   common, landing, pages, workspace, viewer, ai, import, patient
 * All namespaces are merged into the single "translation" namespace, so keys
 * are used as `t('workspace.topbar.import')` (top-level key = file name).
 * Selected language is persisted in localStorage (no medical data there).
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

function initialLang(): LanguageCode {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === 'en' || v === 'ru' || v === 'kg') return v;
  } catch {
    /* storage unavailable */
  }
  return 'en';
}

export function setLanguage(code: LanguageCode) {
  void i18n.changeLanguage(code);
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    /* ignore */
  }
  document.documentElement.lang = code === 'kg' ? 'ky' : code;
}

void i18n.use(initReactI18next).init({
  resources: buildResources(),
  lng: initialLang(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
