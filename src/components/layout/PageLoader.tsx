import { useTranslation } from 'react-i18next';

/**
 * Route fallback while a lazy page chunk loads: the outline of a page (header, title,
 * a hero block, a row of cards) with a calm sweep of light — not a spinner on black.
 */
export function PageLoader() {
  const { t } = useTranslation();
  return (
    <div className="jv-fade flex h-full flex-col bg-bg" role="status" aria-live="polite">
      <span className="sr-only">{t('common.loading')}</span>
      <div className="flex h-14 items-center gap-6 px-6" aria-hidden>
        <div className="skeleton h-6 w-6 rounded-md" />
        <div className="skeleton h-3 w-20" />
        <div className="skeleton h-3 w-16 max-sm:hidden" />
        <div className="skeleton h-3 w-16 max-sm:hidden" />
      </div>
      <div className="hairline" aria-hidden />
      <div className="mx-auto w-full max-w-6xl flex-1 px-6 pt-12 max-sm:px-4" aria-hidden>
        <div className="skeleton h-7 w-56" />
        <div className="skeleton mt-3 h-3.5 w-96 max-w-full" />
        <div className="skeleton mt-8 h-[300px] w-full rounded-[18px]" />
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="skeleton h-28 rounded-xl" />
          <div className="skeleton h-28 rounded-xl" />
          <div className="skeleton h-28 rounded-xl max-sm:hidden" />
        </div>
      </div>
    </div>
  );
}
