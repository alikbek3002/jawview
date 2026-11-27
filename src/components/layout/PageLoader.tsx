import { useTranslation } from 'react-i18next';

export function PageLoader() {
  const { t } = useTranslation();
  return (
    <div className="flex h-full items-center justify-center bg-bg text-fg-2" role="status">
      <span className="mr-3 inline-block h-3 w-3 animate-pulse rounded-full bg-accent" />
      {t('common.loading')}
    </div>
  );
}
