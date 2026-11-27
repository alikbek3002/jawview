import { useTranslation } from 'react-i18next';
import { AnatomyTree } from '@/features/anatomy/AnatomyTree';
import { PropertiesPanel } from '@/features/anatomy/PropertiesPanel';
import { DentalChart } from '@/features/dental-chart/DentalChart';
import { NotesPanel } from '@/features/case-notes/NotesPanel';
import { AiStudioPanel } from '@/features/ai-studio/AiStudioPanel';
import { useUiStore, type SidebarTab } from '@/stores/uiStore';

const TABS: SidebarTab[] = ['anatomy', 'properties', 'ai', 'notes'];

export function RightSidebar() {
  const { t } = useTranslation();
  const tab = useUiStore((s) => s.sidebarTab);
  const setTab = useUiStore((s) => s.setSidebarTab);

  return (
    <aside
      data-testid="right-sidebar"
      className="flex w-[288px] shrink-0 flex-col border-l border-line bg-panel max-lg:absolute max-lg:inset-y-0 max-lg:right-0 max-lg:z-30 max-lg:shadow-2xl"
    >
      <div role="tablist" aria-label="Sidebar" className="flex h-9 shrink-0 border-b border-line">
        {TABS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            data-testid={`tab-${id}`}
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`relative flex-1 truncate px-1 text-[12px] transition-colors ${
              tab === id ? 'text-fg' : 'text-fg-3 hover:text-fg-2'
            }`}
          >
            {t(`workspace.tabs.${id}`)}
            {tab === id && <span className="absolute inset-x-2 bottom-0 h-px bg-accent" aria-hidden />}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="jv-scroll min-h-0 flex-1 overflow-y-auto">
        {tab === 'anatomy' && (
          <>
            <AnatomyTree />
            <DentalChart />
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
