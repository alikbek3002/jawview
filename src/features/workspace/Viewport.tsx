import { lazy, Suspense, useMemo, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useViewerStore } from '@/stores/viewerStore';
import { useCaseStore, isEffectivelyVisible } from '@/stores/caseStore';
import { useUiStore } from '@/stores/uiStore';
import type { WorkspaceLayout } from '@/types/anatomy';
import { xraySession } from '@/services/xraySession';
import { XrayEstimateInfo } from '@/features/xray-to-3d/XrayEstimateInfo';
import { XrayImageView } from '@/features/xray-to-3d/XrayImageView';
import { XrayBlendView } from '@/features/xray-to-3d/XrayBlendView';
import { StatusLegend } from '@/features/xray-to-3d/StatusLegend';
import { estimateChanges, showChange } from './changes';

const JawScene = lazy(() => import('@/features/viewer3d/JawScene'));

/**
 * Demo / imported case: "3D" and "3D and details".
 * X-ray estimate: "X-ray and 3D" (default), "3D only", "Overlay" (blend slider).
 */
function useLayouts(): { id: WorkspaceLayout; key: string }[] {
  const isXray = useCaseStore((s) => s.currentCase?.sourceType === 'xray-estimate');
  return isXray
    ? [
        { id: 'split', key: 'sideBySide' },
        { id: '3d-focus', key: '3d-only' },
        { id: 'blend', key: 'blend' },
      ]
    : [
        { id: '3d-focus', key: '3d-focus' },
        { id: 'split', key: 'split' },
      ];
}

export function useEstimateChanges() {
  const estimate = useCaseStore((s) => (s.currentCase?.sourceType === 'xray-estimate' ? s.currentCase.estimate : undefined));
  return useMemo(() => estimateChanges(estimate), [estimate]);
}

/** Step through the changes (wraps around). */
export function stepChange(delta: number) {
  const c = useCaseStore.getState().currentCase;
  const list = estimateChanges(c?.sourceType === 'xray-estimate' ? c.estimate : undefined);
  if (!list.length) return;
  const ui = useUiStore.getState();
  const vs = useViewerStore.getState();
  const next = vs.highlightChanges ? (ui.changeIndex + delta + list.length) % list.length : 0;
  ui.setChangeIndex(next);
  showChange(list[next]);
}

/** View bar over the model: what to show and from where — in words, not icons. */
function ViewToolbar() {
  const { t } = useTranslation();
  const layout = useViewerStore((s) => s.layout);
  const setLayout = useViewerStore((s) => s.setLayout);
  const cameraPreset = useViewerStore((s) => s.cameraPreset);
  const showRoots = useViewerStore((s) => s.showRoots);
  const highlight = useViewerStore((s) => s.highlightChanges);
  const { requestCameraPreset, setShowRoots, setHighlightChanges, setPresenting } = useViewerStore.getState();
  const hasJaw = useCaseStore((s) => !!s.currentCase?.anatomyObjects.some((o) => o.type === 'jaw'));
  const isXray = useCaseStore((s) => s.currentCase?.sourceType === 'xray-estimate');
  const changes = useEstimateChanges();
  const layouts = useLayouts();
  const blend = layout === 'blend' && isXray;

  const view = (id: string, preset: 'front' | 'right' | 'top', key: string) => (
    <button type="button" data-testid={`tool-${id}`} aria-pressed={cameraPreset === preset} onClick={() => requestCameraPreset(preset)}>
      {t(`workspace.view.${key}`)}
    </button>
  );

  return (
    <div className="flex min-h-10 shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line bg-panel px-2 py-1.5" data-testid="view-toolbar">
      <div className="seg" role="group" aria-label={t('workspace.layout.label')}>
        {layouts.map((l) => (
          <button key={l.id} type="button" data-testid={`layout-${l.id}`} aria-pressed={layout === l.id} onClick={() => setLayout(l.id)}>
            {t(`workspace.layout.${l.key}`)}
          </button>
        ))}
      </div>

      <div className="ml-auto flex flex-wrap items-center gap-2">
        {!blend && (
          <div className="flex items-center gap-1.5">
            <div className="seg" role="group" aria-label={t('workspace.view.label')}>
              {view('front', 'front', 'front')}
              {view('side', 'right', 'side')}
              {view('top', 'top', 'top')}
            </div>
            <button type="button" data-testid="tool-reset" onClick={() => requestCameraPreset('reset')} className="btn btn-ghost btn-sm">
              {t('workspace.view.reset')}
            </button>
          </div>
        )}
        <span className="h-5 w-px bg-line max-md:hidden" aria-hidden />
        {hasJaw && (
          <button
            type="button"
            data-testid="tool-roots"
            aria-pressed={showRoots}
            onClick={() => setShowRoots(!showRoots)}
            className="btn btn-sm btn-toggle"
            title={t('workspace.view.rootsHint')}
          >
            {t('workspace.view.roots')}
          </button>
        )}
        {isXray && (
          <button
            type="button"
            data-testid="tool-changes"
            aria-pressed={highlight}
            disabled={changes.length === 0}
            onClick={() => {
              if (highlight) setHighlightChanges(false);
              else stepChange(0);
            }}
            className="btn btn-sm btn-toggle"
            title={changes.length ? t('workspace.changes.hint') : t('workspace.changes.none')}
          >
            {t('workspace.changes.button', { count: changes.length })}
          </button>
        )}
        <button type="button" data-testid="tool-present" onClick={() => setPresenting(true)} className="btn btn-sm" title={t('workspace.present.hint')}>
          {t('workspace.present.button')}
        </button>
      </div>
    </div>
  );
}

/** "Changes from the X-ray: 2 of 4 · 46 — implant ‹ ›" over the model while the highlight is on. */
function ChangesBar() {
  const { t } = useTranslation();
  const highlight = useViewerStore((s) => s.highlightChanges);
  const presenting = useViewerStore((s) => s.presenting);
  const index = useUiStore((s) => s.changeIndex);
  const changes = useEstimateChanges();
  if (!highlight || changes.length === 0) return null;
  const i = Math.min(index, changes.length - 1);
  const c = changes[i];
  return (
    <div
      className={`absolute top-3 left-3 z-10 flex items-center gap-1 rounded-lg border border-line-strong bg-panel shadow-md ${presenting ? 'p-2' : 'p-1'}`}
      data-testid="changes-bar"
      role="group"
      aria-label={t('workspace.changes.title')}
    >
      <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => stepChange(-1)} aria-label={t('workspace.changes.prev')} data-testid="changes-prev">
        <ChevronLeft size={16} />
      </button>
      <div className={`min-w-[150px] px-1 ${presenting ? 'text-[16px]' : 'text-[13px]'}`} aria-live="polite">
        <div className="font-semibold text-fg" data-testid="changes-current">
          {t('workspace.changes.item', { fdi: c.fdi, status: t(`xray.status.${c.status}`).toLowerCase() })}
        </div>
        <div className="text-[12px] text-fg-3">{t('workspace.changes.counter', { n: i + 1, total: changes.length })}</div>
      </div>
      <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => stepChange(1)} aria-label={t('workspace.changes.next')} data-testid="changes-next">
        <ChevronRight size={16} />
      </button>
      {!presenting && (
        <button
          type="button"
          className="btn btn-ghost btn-icon btn-sm"
          onClick={() => useViewerStore.getState().setHighlightChanges(false)}
          aria-label={t('common.close')}
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

function ScenePane() {
  const { t } = useTranslation();
  const isDemo = useCaseStore((s) => s.currentCase?.isDemo ?? true);
  const sourceType = useCaseStore((s) => s.currentCase?.sourceType);
  return (
    <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden bg-bg-2" data-testid="viewport-3d">
      <Suspense fallback={<div className="h-full w-full bg-bg-2" />}>
        <JawScene variant="workspace" showSyntheticLabel={false} estimateLabel="bottom" className="absolute inset-0 h-full w-full" />
      </Suspense>
      <ChangesBar />
      {/* one label on the model: synthetic demo / local file. The estimate label is drawn by JawScene itself. */}
      {sourceType && sourceType !== 'xray-estimate' && (
        <p
          data-testid="viewport-label"
          className={`pointer-events-none absolute bottom-3 left-3 z-10 max-w-[calc(100%-1.5rem)] rounded-md border border-line bg-panel px-2.5 py-1 text-[12px] ${
            isDemo ? 'text-fg-2' : 'text-warn'
          }`}
        >
          {isDemo ? t('common.syntheticLabel') : t('workspace.overlay.local')}
        </p>
      )}
    </div>
  );
}

/** Source panoramic with the annotation grid (read-only), next to the model. */
function XrayPane() {
  const { t } = useTranslation();
  const entry = useSyncExternalStore(xraySession.subscribe, xraySession.get, xraySession.get);
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col border-r border-line bg-bg" data-testid="xray-pane">
      <div className="flex h-9 shrink-0 items-center gap-3 border-b border-line px-3 text-[12.5px]">
        <span className="font-medium text-fg">{t('workspace.xray.source')}</span>
        {entry?.meta.isSynthetic && <span className="text-fg-3">{t('xray.image.synthetic')}</span>}
        <StatusLegend className="ml-auto max-xl:hidden" />
      </div>
      <div className="min-h-0 flex-1 p-3">
        {entry ? (
          <XrayImageView url={entry.url} width={entry.meta.width} height={entry.meta.height} mode="view" />
        ) : (
          <p className="text-[13px] text-fg-3">{t('workspace.xray.noImage')}</p>
        )}
      </div>
      <p className="shrink-0 px-3 pb-2.5 text-[12px] text-fg-3">{t('workspace.xray.sideHint')}</p>
    </div>
  );
}

function InfoPane() {
  const { t, i18n } = useTranslation();
  const c = useCaseStore((s) => s.currentCase);
  if (!c) return null;
  const objs = c.anatomyObjects;
  const visible = objs.filter((o) => isEffectivelyVisible(objs, o.id)).length;
  const teeth = objs.filter((o) => o.type === 'tooth' && o.fdiNumber).length;
  const isXray = c.sourceType === 'xray-estimate';
  const rows: [string, React.ReactNode][] = [
    [
      t('workspace.info.source'),
      isXray ? t('workspace.info.sourceXray') : c.isDemo ? t('workspace.info.sourceDemo') : t('workspace.info.sourceImported'),
    ],
    [t('workspace.info.created'), new Date(c.createdAt).toLocaleString(i18n.language === 'kg' ? 'ky' : i18n.language)],
    [t('workspace.info.objects'), `${visible} / ${objs.length}`],
    [t('workspace.info.teeth'), teeth],
    [t('workspace.info.notes'), c.notes.length],
    [t('workspace.info.id'), c.id],
  ];
  return (
    <aside className="jv-scroll w-[320px] shrink-0 overflow-y-auto border-l border-line bg-panel px-4 py-4" data-testid="info-panel">
      <h3 className="text-[14px] font-semibold text-fg">{t('workspace.info.title')}</h3>
      <dl className="mt-3 divide-y divide-line border-y border-line">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[120px_1fr] gap-2 py-2 text-[13px]">
            <dt className="text-fg-3">{k}</dt>
            <dd className="min-w-0 break-words text-fg tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      {isXray ? (
        <XrayEstimateInfo />
      ) : (
        <p className={`mt-4 text-[13px] leading-relaxed ${c.isDemo ? 'text-fg-2' : 'text-warn'}`}>
          {c.isDemo ? t('workspace.info.syntheticNotice') : t('workspace.info.importedNotice')}
        </p>
      )}
    </aside>
  );
}

export function Viewport() {
  const layout = useViewerStore((s) => s.layout);
  const presenting = useViewerStore((s) => s.presenting);
  const isXray = useCaseStore((s) => s.currentCase?.sourceType === 'xray-estimate');

  let content: React.ReactNode;
  if (presenting) {
    content = (
      <div className="flex min-h-0 min-w-0 flex-1" data-testid="layout-present-view">
        <ScenePane />
      </div>
    );
  } else if (layout === 'blend' && isXray) {
    content = (
      <div className="flex min-h-0 min-w-0 flex-1" data-testid="layout-blend-view">
        <XrayBlendView testId="workspace-blend" />
      </div>
    );
  } else if (layout === 'split' && isXray) {
    content = (
      <div className="flex min-h-0 min-w-0 flex-1" data-testid="layout-split-view">
        <XrayPane />
        <ScenePane />
      </div>
    );
  } else if (layout === 'split') {
    content = (
      <div className="flex min-h-0 min-w-0 flex-1" data-testid="layout-split-view">
        <ScenePane />
        <InfoPane />
      </div>
    );
  } else {
    content = (
      <div className="flex min-h-0 min-w-0 flex-1" data-testid="layout-3d-focus-view">
        <ScenePane />
      </div>
    );
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      {!presenting && <ViewToolbar />}
      <div className="relative flex min-h-0 min-w-0 flex-1">{content}</div>
    </div>
  );
}

export default Viewport;
