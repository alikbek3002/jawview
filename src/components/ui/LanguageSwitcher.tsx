import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { setLanguage, storedLanguage, systemLanguage, type LanguageCode } from '@/i18n';

/** Language names are written in their own language so anyone can find theirs. */
const OPTIONS: { code: LanguageCode | null; label: string }[] = [
  { code: null, label: '' },
  { code: 'en', label: 'English' },
  { code: 'ru', label: 'Русский' },
  { code: 'kg', label: 'Кыргызча' },
];

/**
 * Language choice — lives in Settings only. The interface starts in the system language;
 * an explicit choice is remembered, "As in the system" forgets it.
 */
export function LanguageSwitcher() {
  const { t } = useTranslation();
  const [stored, setStored] = useState<LanguageCode | null>(() => storedLanguage());
  const sys = systemLanguage();
  const sysName = OPTIONS.find((o) => o.code === sys)?.label ?? 'English';
  return (
    <div role="group" aria-label={t('common.language')} className="seg flex-wrap">
      {OPTIONS.map((o) => (
        <button
          key={o.code ?? 'system'}
          type="button"
          data-testid={`lang-${o.code ?? 'system'}`}
          aria-pressed={stored === o.code}
          onClick={() => {
            setLanguage(o.code);
            setStored(o.code);
          }}
        >
          {o.code ? o.label : t('pages.settings.langSystem', { name: sysName })}
        </button>
      ))}
    </div>
  );
}
