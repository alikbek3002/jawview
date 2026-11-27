import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowUpToLine,
  Grid3x3,
  Hand,
  Maximize,
  Minimize,
  MousePointer2,
  MoveHorizontal,
  Rotate3d,
  RotateCcw,
  Ruler,
  Square,
  ZoomIn,
} from 'lucide-react';
import { Tooltip } from '@/components/ui/Tooltip';
import { useViewerStore } from '@/stores/viewerStore';
import type { ViewerTool } from '@/types/anatomy';

function ToolButton({
  id,
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  id: string;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip label={label} side="right">
      <button
        type="button"
        data-testid={`tool-${id}`}
        aria-label={label}
        aria-pressed={active}
        aria-disabled={disabled || undefined}
        onClick={disabled ? undefined : onClick}
        className={`flex h-9 w-9 items-center justify-center rounded-sm transition-colors ${
          disabled
            ? 'cursor-not-allowed text-fg-3/40'
            : active
              ? 'bg-accent/15 text-accent'
              : 'text-fg-2 hover:bg-panel-hover hover:text-fg'
        }`}
      >
        {children}
      </button>
    </Tooltip>
  );
}

const Sep = () => <span className="my-1 h-px w-6 bg-line" aria-hidden />;

export function LeftToolbar({ onToggleFullscreen }: { onToggleFullscreen: () => void }) {
  const { t } = useTranslation();
  const activeTool = useViewerStore((s) => s.activeTool);
  const showGrid = useViewerStore((s) => s.showGrid);
  const fullscreen = useViewerStore((s) => s.fullscreen);
  const cameraPreset = useViewerStore((s) => s.cameraPreset);
  const { setTool, requestCameraPreset, toggleGrid } = useViewerStore.getState();

  const tools: { id: ViewerTool; icon: ReactNode }[] = [
    { id: 'select', icon: <MousePointer2 size={16} /> },
    { id: 'rotate', icon: <Rotate3d size={16} /> },
    { id: 'pan', icon: <Hand size={16} /> },
    { id: 'zoom', icon: <ZoomIn size={16} /> },
  ];

  return (
    <nav
      aria-label="Tools"
      data-testid="left-toolbar"
      className="flex w-[52px] shrink-0 flex-col items-center gap-0.5 border-r border-line bg-panel py-2"
    >
      {tools.map((tl) => (
        <ToolButton key={tl.id} id={tl.id} label={t(`workspace.tools.${tl.id}`)} active={activeTool === tl.id} onClick={() => setTool(tl.id)}>
          {tl.icon}
        </ToolButton>
      ))}
      <Sep />
      <ToolButton id="reset" label={t('workspace.tools.reset')} onClick={() => requestCameraPreset('reset')}>
        <RotateCcw size={16} />
      </ToolButton>
      <ToolButton id="front" label={t('workspace.tools.front')} active={cameraPreset === 'front'} onClick={() => requestCameraPreset('front')}>
        <Square size={15} />
      </ToolButton>
      <ToolButton id="side" label={t('workspace.tools.side')} active={cameraPreset === 'right'} onClick={() => requestCameraPreset('right')}>
        <MoveHorizontal size={16} />
      </ToolButton>
      <ToolButton id="top" label={t('workspace.tools.top')} active={cameraPreset === 'top'} onClick={() => requestCameraPreset('top')}>
        <ArrowUpToLine size={16} />
      </ToolButton>
      <Sep />
      <ToolButton id="grid" label={t('workspace.tools.grid')} active={showGrid} onClick={toggleGrid}>
        <Grid3x3 size={16} />
      </ToolButton>
      <ToolButton id="fullscreen" label={t('workspace.tools.fullscreen')} active={fullscreen} onClick={onToggleFullscreen}>
        {fullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
      </ToolButton>
      <Sep />
      <ToolButton id="measure" label={t('workspace.tools.measure')} disabled>
        <Ruler size={16} />
      </ToolButton>
    </nav>
  );
}

export default LeftToolbar;
