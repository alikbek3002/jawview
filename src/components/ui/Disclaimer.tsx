import { TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** Visible, non-intrusive research disclaimer. Required on every app screen. */
export function Disclaimer({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <p className={`flex items-center gap-1.5 text-[11px] text-warn/90 ${className}`} data-testid="disclaimer">
      <TriangleAlert size={12} aria-hidden />
      {t('common.disclaimer')}
    </p>
  );
}
