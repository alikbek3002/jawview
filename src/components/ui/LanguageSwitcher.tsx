import { useTranslation } from 'react-i18next';
import { LANGUAGES, setLanguage, type LanguageCode } from '@/i18n';

export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { t, i18n } = useTranslation();
  return (
    <div role="group" aria-label={t('common.language')} className={`flex overflow-hidden rounded-md border border-line ${className}`}>
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          type="button"
          data-testid={`lang-${l.code}`}
          onClick={() => setLanguage(l.code as LanguageCode)}
          aria-pressed={i18n.language === l.code}
          className={`px-2 py-1 text-xs font-medium transition-colors ${
            i18n.language === l.code ? 'bg-accent/15 text-accent' : 'text-fg-2 hover:text-fg'
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
