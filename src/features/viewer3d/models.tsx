import { useEffect, useRef, useState } from 'react';
import type { Mesh, Object3D } from 'three';
import { buildSyntheticJaw, type SyntheticJaw } from '@/engines/geometry/syntheticJaw';
import { sceneRegistry } from '@/services/sceneRegistry';
import { useCaseStore } from '@/stores/caseStore';
import { useViewerStore } from '@/stores/viewerStore';
import { applyAnatomyState } from './anatomySync';

export function syncNow() {
  const s = useCaseStore.getState();
  const v = useViewerStore.getState();
  const isEstimate = s.currentCase?.sourceType === 'xray-estimate';
  applyAnatomyState(s.currentCase?.anatomyObjects ?? [], s.selectedObjectId, s.hoveredObjectId, {
    showRoots: v.showRoots,
    highlightChanges: isEstimate && v.highlightChanges,
  });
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
    sceneRegistry.modelCommitted(jaw.group);
  }, [jaw]);
  return jaw ? <primitive object={jaw.group} /> : null;
}

const REBUILD_MS = 100;

/**
 * Personalised parametric jaw estimated from a 2D X-ray (case.estimate).
 * Rebuilt (throttled to ~100 ms) whenever the estimate object changes; the old
 * geometry/materials are disposed after the new model is committed. The camera is
 * not touched here: it is fitted once by the case's camera request.
 */
export function EstimatedModel() {
  const estimate = useCaseStore((s) => s.currentCase?.estimate);
  const [params, setParams] = useState(estimate);
  const [jaw, setJaw] = useState<SyntheticJaw | null>(null);
  const lastBuild = useRef(0);

  // throttle: at most one rebuild per REBUILD_MS while sliders move, trailing edge guaranteed
  useEffect(() => {
    if (estimate === params) return;
    const wait = Math.max(0, REBUILD_MS - (performance.now() - lastBuild.current));
    const t = setTimeout(() => setParams(estimate), wait);
    return () => clearTimeout(t);
  }, [estimate, params]);

  useEffect(() => {
    if (!params) return;
    lastBuild.current = performance.now();
    setJaw(buildSyntheticJaw(params));
  }, [params]);

  useEffect(() => {
    if (!jaw) return;
    for (const [ref, mesh] of jaw.meshes) sceneRegistry.register(ref, mesh);
    for (const [ref, mesh] of jaw.gaps) sceneRegistry.register(ref, mesh);
    syncNow();
    useViewerStore.getState().setModelLoaded(true);
    sceneRegistry.modelCommitted(jaw.group);
    return () => {
      for (const [ref, mesh] of jaw.meshes) sceneRegistry.unregister(ref, mesh);
      for (const [ref, mesh] of jaw.gaps) sceneRegistry.unregister(ref, mesh);
      jaw.dispose();
    };
  }, [jaw]);

  useEffect(
    () => () => {
      useViewerStore.getState().setModelLoaded(false);
    },
    [],
  );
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
    sceneRegistry.modelCommitted(root);
    return () => {
      for (const [ref, o] of regs) sceneRegistry.unregister(ref, o);
      useViewerStore.getState().setModelLoaded(false);
    };
  }, [root]);
  return <primitive object={root} />;
}
