import { lazy, Suspense, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Columns2, Info, Layers2, Layers3, Square } from 'lucide-react';
import { useViewerStore } from '@/stores/viewerStore';
import { useCaseStore, isEffectivelyVisible } from '@/stores/caseStore';
import type { WorkspaceLayout } from '@/types/anatomy';
import { xraySession } from '@/services/xraySession';
import { XrayEstimateInfo } from '@/features/xray-to-3d/XrayEstimateInfo';
import { XrayImageView } from '@/features/xray-to-3d/XrayImageView';
import { XrayBlendView } from '@/features/xray-to-3d/XrayBlendView';

const JawScene = lazy(() => import('@/features/viewer3d/JawScene'));

/**
 * Demo / imported case: "3D" and "3D + info".
 * X-ray estimate: "X-ray | side by side | 3D" plus "X-ray ↔ 3D" (blend slider).
 * The empty "four windows" view (no volume data) is gone: DICOM/MPR is future work.
 */
function useLayouts(): { id: WorkspaceLayout; icon: React.ReactNode; key: string }[] {
  const isXray = useCaseStore((s) => s.currentCase?.sourceType === 'xray-estimate');
  return isXray
    ? [
        { id: '3d-focus', icon: <Square size={13} />, key: '3d-focus' },
        { id: 'split', icon: <Columns2 size={13} />, key: 'sideBySide' },
        { id: 'blend', icon: <Layers2 size={13} />, key: 'blend' },
      ]
    : [
        { id: '3d-focus', icon: <Square size={13} />, key: '3d-focus' },
        { id: 'split', icon: <Info size={13} />, key: 'split' },
      ];
}

function LayoutSwitcher() {
  const { t } = useTranslation();
  const layout = useViewerStore((s) => s.layout);
  const setLayout = useViewerStore((s) => s.setLayout);
  const layouts = useLayouts();
  return (
    <div role="group" aria-label={t('workspace.layout.label')} className="flex overflow-hidden rounded-md border border-line bg-panel/90 backdrop-blur">
      {layouts.map((l) => (
        <button
          key={l.id}
          type="button"
          data-testid={`layout-${l.id}`}
          aria-pressed={layout === l.id}
          title={t(`workspace.layout.${l.key}`)}
          onClick={() => setLayout(l.id)}
          className={`flex h-8 items-center gap-1.5 px-2.5 text-[12.5px] ${
            layout === l.id ? 'bg-accent/15 text-accent' : 'text-fg-2 hover:bg-panel-hover hover:text-fg'
          }`}
        >
          {l.icon}
          <span className="hidden xl:inline">{t(`workspace.layout.${l.key}`)}</span>
        </button>
      ))}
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
      {/* one label on the model: synthetic demo / local file. The estimate chip is drawn by JawScene itself. */}
      {sourceType && sourceType !== 'xray-estimate' && (
        <p
          data-testid="viewport-label"
          className={`pointer-events-none absolute bottom-2 left-2 z-10 flex items-center gap-1.5 rounded-sm border bg-bg/70 px-2 py-1 text-[11.5px] backdrop-blur ${
            isDemo ? 'border-line text-fg-2' : 'border-warn/40 text-warn'
          }`}
        >
          <Layers3 size={11} />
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
      <div className="flex h-9 shrink-0 items-center gap-2 border-b border-line px-3 text-[12px]">
        <span className="text-fg-2">{t('workspace.xray.source')}</span>
        {entry?.meta.isSynthetic && (
          <span className="rounded-sm border border-warn/40 px-1.5 py-px text-[10.5px] tracking-wide text-warn uppercase">{t('xray.image.synthetic')}</span>
        )}
      </div>
      <div className="min-h-0 flex-1 p-3">
        {entry ? (
          <XrayImageView url={entry.url} width={entry.meta.width} height={entry.meta.height} mode="view" />
        ) : (
          <p className="text-[12px] text-fg-3">{t('workspace.xray.noImage')}</p>
        )}
      </div>
      <p className="shrink-0 px-3 pb-2 text-[11.5px] text-fg-3">{t('workspace.xray.sideHint')}</p>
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
    [t('workspace.info.id'), <span className="font-mono">{c.id}</span>],
    [
      t('workspace.info.source'),
      isXray ? t('workspace.info.sourceXray') : c.isDemo ? t('workspace.info.sourceDemo') : t('workspace.info.sourceImported'),
    ],
    [t('workspace.info.created'), new Date(c.createdAt).toLocaleString(i18n.language === 'kg' ? 'ky' : i18n.language)],
    [t('workspace.info.objects'), objs.length],
    [t('workspace.info.visible'), visible],
    [t('workspace.info.teeth'), teeth],
    [t('workspace.info.notes'), c.notes.length],
  ];
  return (
    <aside className="jv-scroll w-[320px] shrink-0 overflow-y-auto border-l border-line bg-panel px-4 py-3" data-testid="info-panel">
      <h3 className="mb-2 flex items-center gap-1.5 text-[10.5px] font-semibold tracking-wider text-fg-3 uppercase">
        <Info size={12} />
        {t('workspace.info.title')}
      </h3>
      <dl className="divide-y divide-line/60 border-y border-line">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[110px_1fr] gap-2 py-1.5 text-[13px]">
            <dt className="text-[12px] text-fg-3">{k}</dt>
            <dd className="min-w-0 break-words text-fg tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      {isXray ? (
        <XrayEstimateInfo />
      ) : (
        <p className={`mt-3 text-[12px] leading-snug ${c.isDemo ? 'text-fg-2' : 'text-warn'}`}>
          {c.isDemo ? t('workspace.info.syntheticNotice') : t('workspace.info.importedNotice')}
        </p>
      )}
    </aside>
  );
}

export function Viewport() {
  const layout = useViewerStore((s) => s.layout);
  const isXray = useCaseStore((s) => s.currentCase?.sourceType === 'xray-estimate');

  let content: React.ReactNode;
  if (layout === 'blend' && isXray) {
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
    <div className="relative flex min-h-0 min-w-0 flex-1">
      {content}
      <div className="absolute top-2 right-2 z-20">
        <LayoutSwitcher />
      </div>
    </div>
  );
}

export default Viewport;
