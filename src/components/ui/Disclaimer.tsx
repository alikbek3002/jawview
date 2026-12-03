import { useTranslation } from 'react-i18next';

/** Research disclaimer. Always visible on app screens; calm text, not a warning banner. */
export function Disclaimer({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <p className={`text-[12px] text-fg-3 ${className}`} data-testid="disclaimer">
      {t('common.disclaimer')}
    </p>
  );
}
