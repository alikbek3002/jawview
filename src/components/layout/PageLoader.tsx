import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function PageLoader() {
  const { t } = useTranslation();
  return (
    <div className="flex h-full items-center justify-center gap-2 bg-bg text-[13px] text-fg-2" role="status">
      <Loader2 size={16} className="animate-spin text-fg-3" aria-hidden />
      {t('common.loading')}
    </div>
  );
}
