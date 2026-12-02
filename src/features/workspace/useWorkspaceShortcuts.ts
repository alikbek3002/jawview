import { useEffect } from 'react';
import { useViewerStore } from '@/stores/viewerStore';
import { useUiStore } from '@/stores/uiStore';
import { stepChange } from './Viewport';

function isTyping(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

/**
 * 1 front, 2 side, 3 top, 0 reset view, R roots, C next change, G grid,
 * F presentation (Esc leaves), ← / → previous / next change.
 * Ignored while typing or when a modal is open.
 */
export function useWorkspaceShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      if (useUiStore.getState().importOpen) return;
      const v = useViewerStore.getState();
      switch (e.key.toLowerCase()) {
        case '1': v.requestCameraPreset('front'); break;
        case '2': v.requestCameraPreset('right'); break;
        case '3': v.requestCameraPreset('top'); break;
        case '0': v.requestCameraPreset('reset'); break;
        case 'r': case 'к': v.setShowRoots(!v.showRoots); break;
        case 'c': case 'с': stepChange(1); break;
        case 'arrowright': if (!v.highlightChanges && !v.presenting) return; stepChange(1); break;
        case 'arrowleft': if (!v.highlightChanges && !v.presenting) return; stepChange(-1); break;
        case 'g': case 'п': v.toggleGrid(); break;
        case 'f': case 'а': v.setPresenting(!v.presenting); break;
        case 'escape': if (!v.presenting) return; v.setPresenting(false); break;
        default: return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
