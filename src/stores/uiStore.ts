import { create } from 'zustand';

/** Workspace chrome state (panels, modals). No medical data here. */
export type SidebarTab = 'anatomy' | 'properties' | 'ai' | 'notes';

interface UiState {
  importOpen: boolean;
  sidebarOpen: boolean;
  sidebarTab: SidebarTab;
  /** which "change from the X-ray" the camera is showing (index into estimateChanges) */
  changeIndex: number;
  setImportOpen: (v: boolean) => void;
  setSidebarOpen: (v: boolean) => void;
  toggleSidebar: () => void;
  setSidebarTab: (t: SidebarTab) => void;
  setChangeIndex: (i: number) => void;
}

export const useUiStore = create<UiState>((set) => ({
  importOpen: false,
  sidebarOpen: true,
  sidebarTab: 'anatomy',
  changeIndex: 0,
  setImportOpen: (importOpen) => set({ importOpen }),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarTab: (sidebarTab) => set({ sidebarTab }),
  setChangeIndex: (changeIndex) => set({ changeIndex }),
}));
