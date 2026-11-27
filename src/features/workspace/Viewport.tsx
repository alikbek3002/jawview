import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { Columns2, Info, LayoutGrid, Square, TriangleAlert, Layers3 } from 'lucide-react';
import { useViewerStore } from '@/stores/viewerStore';
import { useCaseStore, isEffectivelyVisible } from '@/stores/caseStore';
import type { WorkspaceLayout } from '@/types/anatomy';
import { XrayEstimateInfo } from '@/features/xray-to-3d/XrayEstimateInfo';

const JawScene = lazy(() => import('@/features/viewer3d/JawScene'));

const LAYOUTS: { id: WorkspaceLayout; icon: React.ReactNode }[] = [
  { id: '3d-focus', icon: <Square size={13} /> },
  { id: 'quad', icon: <LayoutGrid size={13} /> },
  { id: 'split', icon: <Columns2 size={13} /> },
];

function LayoutSwitcher() {
  const { t } = useTranslation();
  const layout = useViewerStore((s) => s.layout);
  const setLayout = useViewerStore((s) => s.setLayout);
  return (
    <div role="group" aria-label={t('workspace.layout.label')} className="flex overflow-hidden rounded-sm border border-line bg-panel/90 backdrop-blur">
      {LAYOUTS.map((l) => (
        <button
          key={l.id}
          type="button"
          data-testid={`layout-${l.id}`}
          aria-pressed={layout === l.id}
          title={t(`workspace.layout.${l.id}`)}
          aria-label={t(`workspace.layout.${l.id}`)}
          onClick={() => setLayout(l.id)}
          className={`flex h-7 w-8 items-center justify-center ${layout === l.id ? 'bg-accent/15 text-accent' : 'text-fg-2 hover:bg-panel-hover hover:text-fg'}`}
        >
          {l.icon}
        </button>
      ))}
    </div>
  );
}

function PaneLabel({ children }: { children: React.ReactNode }) {
  return <span className="pointer-events-none absolute top-2 left-2 z-10 text-[10.5px] font-semibold tracking-wider text-fg-3 uppercase">{children}</span>;
}

function ScenePane({ showChrome }: { showChrome: boolean }) {
  const { t } = useTranslation();
  const isDemo = useCaseStore((s) => s.currentCase?.isDemo ?? true);
  const hasCase = useCaseStore((s) => s.currentCase !== null);
  const isXray = useCaseStore((s) => s.currentCase?.sourceType === 'xray-estimate');
  return (
    <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden bg-bg-2" data-testid="viewport-3d">
      <Suspense fallback={<div className="h-full w-full bg-bg-2" />}>
        <JawScene variant="workspace" showSyntheticLabel={false} className="absolute inset-0 h-full w-full" />
      </Suspense>
      {showChrome && (
        <div className="absolute top-2 right-2 z-10">
          <LayoutSwitcher />
        </div>
      )}
      {hasCase && (
        <p
          data-testid="viewport-label"
          className={`pointer-events-none absolute bottom-2 left-2 z-10 flex items-center gap-1.5 rounded-sm border bg-bg/70 px-2 py-1 text-[11px] backdrop-blur ${
            isDemo ? 'border-line text-fg-2' : 'border-warn/40 text-warn'
          }`}
        >
          {isDemo ? <Layers3 size={11} /> : <TriangleAlert size={11} />}
          {isDemo ? t('common.syntheticLabel') : isXray ? t('workspace.overlay.xray') : t('workspace.overlay.local')}
        </p>
      )}
    </div>
  );
}

function SlicePane({ plane }: { plane: 'axial' | 'coronal' | 'sagittal' }) {
  const { t } = useTranslation();
  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 items-center justify-center bg-bg-2" data-testid={`slice-${plane}`}>
      <PaneLabel>{t(`workspace.slices.${plane}`)}</PaneLabel>
      <div className="max-w-[240px] px-4 text-center">
        <p className="text-[12px] font-medium text-fg-2">{t('workspace.slices.emptyTitle')}</p>
        <p className="mt-1 text-[11px] leading-snug text-fg-3">{t('workspace.slices.emptyBody')}</p>
        <p className="mt-2 inline-block rounded-sm border border-line px-1.5 py-px text-[10.5px] text-fg-3">{t('workspace.slices.future')}</p>
      </div>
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

  if (layout === 'quad') {
    return (
      <div className="relative grid min-h-0 min-w-0 flex-1 grid-cols-2 grid-rows-2 gap-px bg-line" data-testid="layout-quad-view">
        <ScenePane showChrome />
        <SlicePane plane="axial" />
        <SlicePane plane="coronal" />
        <SlicePane plane="sagittal" />
      </div>
    );
  }
  if (layout === 'split') {
    return (
      <div className="flex min-h-0 min-w-0 flex-1" data-testid="layout-split-view">
        <ScenePane showChrome />
        <InfoPane />
      </div>
    );
  }
  return (
    <div className="flex min-h-0 min-w-0 flex-1" data-testid="layout-3d-focus-view">
      <ScenePane showChrome />
    </div>
  );
}

export default Viewport;
