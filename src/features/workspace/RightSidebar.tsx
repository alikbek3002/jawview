import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { AnatomyTree } from '@/features/anatomy/AnatomyTree';
import { PropertiesPanel } from '@/features/anatomy/PropertiesPanel';
import { DentalChart } from '@/features/dental-chart/DentalChart';
import { NotesPanel } from '@/features/case-notes/NotesPanel';
import { AiStudioPanel } from '@/features/ai-studio/AiStudioPanel';
import { useUiStore, type SidebarTab } from '@/stores/uiStore';
import { useCaseStore } from '@/stores/caseStore';
import { MarkedTeeth } from './MarkedTeeth';

/** The CT segmentation demo is research, not part of the X-ray → 3D flow: reachable from "More", not a tab. */
const TABS: SidebarTab[] = ['anatomy', 'properties', 'notes'];

export function RightSidebar() {
  const { t } = useTranslation();
  const tab = useUiStore((s) => s.sidebarTab);
  const setTab = useUiStore((s) => s.setSidebarTab);
  const isXray = useCaseStore((s) => s.currentCase?.sourceType === 'xray-estimate');
  const noteCount = useCaseStore((s) => s.currentCase?.notes.length ?? 0);

  return (
    <aside
      data-testid="right-sidebar"
      className="jv-side-in flex w-[340px] shrink-0 flex-col border-l border-line bg-gradient-to-b from-panel-2 to-panel max-lg:absolute max-lg:inset-y-0 max-lg:right-0 max-lg:z-30 max-lg:shadow-xl"
    >
      {tab === 'ai' ? (
        <div className="flex h-10 shrink-0 items-center gap-2 border-b border-line px-3">
          <span className="text-[13px] font-medium text-fg">{t('workspace.tabs.ai')}</span>
          <span className="text-[12px] text-fg-3">· {t('workspace.tabs.research')}</span>
          <button type="button" data-testid="ai-close" aria-label={t('common.close')} onClick={() => setTab('anatomy')} className="btn btn-ghost btn-icon btn-sm ml-auto">
            <X size={14} />
          </button>
        </div>
      ) : (
        <div role="tablist" aria-label={t('workspace.tabs.label')} className="relative flex h-11 shrink-0 border-b border-line px-1">
          {/* one indicator slides between the tabs */}
          <span
            aria-hidden
            className="pointer-events-none absolute bottom-0 left-1 flex h-0.5 justify-center transition-transform duration-[280ms] ease-[var(--jv-ease-out)]"
            style={{ width: `calc((100% - 8px) / ${TABS.length})`, transform: `translateX(${Math.max(0, TABS.indexOf(tab)) * 100}%)` }}
          >
            <span className="h-full w-[calc(100%-24px)] rounded-full bg-gradient-to-r from-accent to-accent-2 shadow-[0_0_10px_rgba(124,224,255,0.5)]" />
          </span>
          {TABS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              data-testid={`tab-${id}`}
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`relative flex-1 truncate px-2 text-[13px] font-medium transition-colors duration-200 ${tab === id ? 'text-fg' : 'text-fg-3 hover:text-fg-2'}`}
            >
              {t(`workspace.tabs.${id}`)}
              {id === 'notes' && noteCount > 0 && <span className="ml-1 text-fg-3 tabular-nums">{noteCount}</span>}
            </button>
          ))}
        </div>
      )}
      <div role="tabpanel" key={tab} className="jv-step jv-scroll min-h-0 flex-1 overflow-y-auto">
        {tab === 'anatomy' && (
          <>
            <DentalChart />
            {isXray && <MarkedTeeth />}
            <div className="border-t border-line">
              <AnatomyTree collapsedGroups />
            </div>
          </>
        )}
        {tab === 'properties' && <PropertiesPanel />}
        {tab === 'ai' && <AiStudioPanel />}
        {tab === 'notes' && <NotesPanel />}
      </div>
    </aside>
  );
}

export default RightSidebar;
