import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';
import { Disclaimer } from '@/components/ui/Disclaimer';
import { useViewerStore } from '@/stores/viewerStore';
import { useCaseStore } from '@/stores/caseStore';

export function StatusBar() {
  const { t } = useTranslation();
  const tool = useViewerStore((s) => s.activeTool);
  const layout = useViewerStore((s) => s.layout);
  const modelLoaded = useViewerStore((s) => s.modelLoaded);
  const fps = useViewerStore((s) => s.fps);
  const count = useCaseStore((s) => s.currentCase?.anatomyObjects.length ?? 0);
  const isXray = useCaseStore((s) => s.currentCase?.sourceType === 'xray-estimate');
  const layoutKey = isXray && layout === 'split' ? 'sideBySide' : layout;

  const sep = <span className="h-3 w-px bg-line" aria-hidden />;

  return (
    <footer
      data-testid="status-bar"
      className="flex h-7 shrink-0 items-center gap-3 overflow-hidden border-t border-line bg-panel px-3 text-[11px] whitespace-nowrap text-fg-3"
    >
      <span className="text-fg-2">{t('workspace.status.prototype')}</span>
      {sep}
      <span>
        {t('workspace.status.mode')}: <span className="text-fg-2">{t(`workspace.tools.toolNames.${tool}`)}</span> ·{' '}
        <span className="text-fg-2">{t(`workspace.layout.${layoutKey}`)}</span>
      </span>
      {sep}
      <span className="flex items-center gap-1.5" data-testid="status-model">
        <span className={`h-1.5 w-1.5 rounded-full ${modelLoaded ? 'bg-accent' : 'bg-fg-3'}`} aria-hidden />
        {modelLoaded ? t('workspace.status.modelLoaded') : t('workspace.status.modelLoading')}
      </span>
      {sep}
      <span data-testid="status-objects">{t('workspace.status.objects', { count })}</span>
      {fps !== null && (
        <>
          {sep}
          <span className="font-mono tabular-nums" data-testid="status-fps">
            {t('workspace.status.fps', { fps: Math.round(fps) })}
          </span>
        </>
      )}
      {sep}
      <span className="flex items-center gap-1 text-accent" data-testid="local-indicator" title={t('common.localOnlyHint')}>
        <Lock size={11} aria-hidden />
        {t('workspace.status.localSession')}
      </span>
      <span className="ml-auto min-w-0 overflow-hidden" title={t('common.disclaimer')}>
        <Disclaimer />
      </span>
    </footer>
  );
}

export default StatusBar;
