import { useTranslation } from 'react-i18next';
import { useViewerStore } from '@/stores/viewerStore';
import { useCaseStore } from '@/stores/caseStore';

/** One quiet line: where the data lives, what is loaded, and the research disclaimer. */
export function StatusBar() {
  const { t } = useTranslation();
  const modelLoaded = useViewerStore((s) => s.modelLoaded);
  const fps = useViewerStore((s) => s.fps);
  const count = useCaseStore((s) => s.currentCase?.anatomyObjects.length ?? 0);

  return (
    <footer
      data-testid="status-bar"
      className="flex h-7 shrink-0 items-center gap-4 overflow-hidden border-t border-line bg-bg px-3 text-[12px] whitespace-nowrap text-fg-3"
    >
      <span data-testid="local-indicator" title={t('common.localOnlyHint')} className="inline-flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-ok shadow-[0_0_6px_rgba(111,211,160,0.7)]" aria-hidden />
        {t('workspace.status.localSession')}
      </span>
      <span data-testid="status-model">{modelLoaded ? t('workspace.status.objects', { count }) : t('workspace.status.modelLoading')}</span>
      <span data-testid="status-objects" className="sr-only">
        {t('workspace.status.objects', { count })}
      </span>
      {fps !== null && (
        <span className="tabular-nums max-lg:hidden" data-testid="status-fps">
          {t('workspace.status.fps', { fps: Math.round(fps) })}
        </span>
      )}
      <span className="ml-auto min-w-0 truncate" title={t('common.disclaimer')} data-testid="disclaimer">
        {t('common.disclaimer')}
      </span>
    </footer>
  );
}

export default StatusBar;
