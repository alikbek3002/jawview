import { useEffect } from 'react';
import { useViewerStore } from '@/stores/viewerStore';
import { useUiStore } from '@/stores/uiStore';

function isTyping(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

/** V/R/P/Z tools, F front, S side, T top, 0 reset, G grid. Ignored while typing or when a modal is open. */
export function useWorkspaceShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      if (useUiStore.getState().importOpen) return;
      const v = useViewerStore.getState();
      switch (e.key.toLowerCase()) {
        case 'v': v.setTool('select'); break;
        case 'r': v.setTool('rotate'); break;
        case 'p': v.setTool('pan'); break;
        case 'z': v.setTool('zoom'); break;
        case 'f': v.requestCameraPreset('front'); break;
        case 's': v.requestCameraPreset('right'); break;
        case 't': v.requestCameraPreset('top'); break;
        case '0': v.requestCameraPreset('reset'); break;
        case 'g': v.toggleGrid(); break;
        default: return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
