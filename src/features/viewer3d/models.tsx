import { useEffect, useState } from 'react';
import type { Mesh, Object3D } from 'three';
import { buildSyntheticJaw, type SyntheticJaw } from '@/engines/geometry/syntheticJaw';
import { sceneRegistry } from '@/services/sceneRegistry';
import { useCaseStore } from '@/stores/caseStore';
import { useViewerStore } from '@/stores/viewerStore';
import { applyAnatomyState } from './anatomySync';

export function syncNow() {
  const s = useCaseStore.getState();
  applyAnatomyState(s.currentCase?.anatomyObjects ?? [], s.selectedObjectId, s.hoveredObjectId);
}

/** Procedural synthetic demo jaw. Geometry is built once per mount and disposed on unmount. */
export function DemoModel() {
  // Built inside the effect (not useMemo) so StrictMode's mount/unmount/mount
  // cycle never reuses a disposed model.
  const [jaw, setJaw] = useState<SyntheticJaw | null>(null);
  useEffect(() => {
    const j = buildSyntheticJaw();
    for (const [ref, mesh] of j.meshes) sceneRegistry.register(ref, mesh);
    setJaw(j);
    return () => {
      for (const [ref, mesh] of j.meshes) sceneRegistry.unregister(ref, mesh);
      useViewerStore.getState().setModelLoaded(false);
      j.dispose();
    };
  }, []);
  useEffect(() => {
    if (!jaw) return;
    syncNow();
    useViewerStore.getState().setModelLoaded(true);
  }, [jaw]);
  return jaw ? <primitive object={jaw.group} /> : null;
}

/**
 * The user's imported model. The root is owned by sceneRegistry (set by the
 * Import Center via `sceneRegistry.setImported`) and disposed there.
 */
export function ImportedModel({ root }: { root: Object3D }) {
  useEffect(() => {
    const regs: Array<[string, Object3D]> = [];
    root.traverse((o) => {
      const ref = o.userData.meshReference as string | undefined;
      if ((o as Mesh).isMesh && ref) {
        sceneRegistry.register(ref, o);
        regs.push([ref, o]);
      }
    });
    syncNow();
    useViewerStore.getState().setModelLoaded(true);
    return () => {
      for (const [ref, o] of regs) sceneRegistry.unregister(ref, o);
      useViewerStore.getState().setModelLoaded(false);
    };
  }, [root]);
  return <primitive object={root} />;
}
