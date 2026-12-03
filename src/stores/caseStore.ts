import { create } from 'zustand';
import type { AnatomyObject, CaseNote, JawCase } from '@/types/anatomy';
import { buildDemoAnatomy } from '@/data/demoAnatomy';
import type { JawEstimateParams, XrayImageMeta } from '@/types/xray';
import { DEMO_CASES, DEFAULT_CASE_ID } from '@/data/demoCases';
import { sceneRegistry } from '@/services/sceneRegistry';
import { useViewerStore } from '@/stores/viewerStore';

/**
 * Current case + anatomy object state. Single source of truth for
 * visibility / opacity / color / selection. The 3D scene subscribes to it;
 * the right sidebar, dental chart and patient mode read and write it.
 *
 * Medical files are never stored here (only metadata) and never persisted.
 */

interface CaseState {
  currentCase: JawCase | null;
  selectedObjectId: string | null;
  hoveredObjectId: string | null;
  /** id of the object currently isolated, or null */
  isolatedObjectId: string | null;

  loadDemoCase: (caseId?: string) => void;
  /** Called by Import Center after a model was parsed into the scene registry */
  loadImportedCase: (fileName: string, objects: AnatomyObject[]) => void;
  clearSession: () => void;
  /** Open an estimated 3D model built from a 2D X-ray (parametric, not measured). */
  loadEstimatedCase: (params: JawEstimateParams, xray: XrayImageMeta, title?: string | null) => void;
  /** Rename the current case (in memory only). */
  renameCase: (title: string) => void;
  /** Update estimate params of the current 'xray-estimate' case (3D rebuilds). Keeps visibility/selection where possible. */
  updateEstimate: (params: JawEstimateParams) => void;

  select: (id: string | null) => void;
  hover: (id: string | null) => void;
  setVisibility: (id: string, visible: boolean) => void;
  toggleVisibility: (id: string) => void;
  setOpacity: (id: string, opacity: number) => void;
  setColor: (id: string, color: string) => void;
  isolate: (id: string) => void;
  showAll: () => void;
  /** Show only objects of one arch (patient mode) */
  showArch: (arch: 'upper' | 'lower') => void;
  /** Bulk replace visibility (AI demo reveal) */
  setVisibleSet: (visibleIds: string[]) => void;

  addNote: (text: string, objectId?: string | null) => void;
  removeNote: (noteId: string) => void;
}

const nowIso = () => new Date().toISOString();
const uid = () => Math.random().toString(36).slice(2, 10);

function patchObjects(c: JawCase | null, fn: (o: AnatomyObject) => AnatomyObject): JawCase | null {
  if (!c) return c;
  return { ...c, anatomyObjects: c.anatomyObjects.map(fn) };
}

/** ids of `id`, all its descendants */
export function subtreeIds(objs: AnatomyObject[], id: string): Set<string> {
  const out = new Set<string>([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const o of objs) {
      if (o.parentId && out.has(o.parentId) && !out.has(o.id)) {
        out.add(o.id);
        grew = true;
      }
    }
  }
  return out;
}

function ancestorIds(objs: AnatomyObject[], id: string): Set<string> {
  const byId = new Map(objs.map((o) => [o.id, o]));
  const out = new Set<string>();
  let cur = byId.get(id)?.parentId ?? null;
  while (cur) {
    out.add(cur);
    cur = byId.get(cur)?.parentId ?? null;
  }
  return out;
}

/** Object is rendered only if it and all its ancestors are visible. */
export function isEffectivelyVisible(objs: AnatomyObject[], id: string): boolean {
  const byId = new Map(objs.map((o) => [o.id, o]));
  let cur = byId.get(id);
  while (cur) {
    if (!cur.visibility) return false;
    cur = cur.parentId ? byId.get(cur.parentId) : undefined;
  }
  return true;
}

/** Anatomy objects for an estimated case: missing teeth have no object (chart shows them inactive). */
export function buildEstimatedAnatomy(params: JawEstimateParams): AnatomyObject[] {
  return buildDemoAnatomy()
    .filter((o) => o.fdiNumber === undefined || params.teeth[o.fdiNumber]?.status !== 'missing')
    .map((o) => ({
      ...o,
      source: 'xray-estimate' as const,
      isSynthetic: false,
      ...(o.fdiNumber !== undefined && { toothStatus: params.teeth[o.fdiNumber]?.status ?? 'present' }),
    }));
}

function makeDemoCase(caseId: string): JawCase {
  const def = DEMO_CASES.find((d) => d.id === caseId) ?? DEMO_CASES[0];
  const objs = buildDemoAnatomy().map((o) => (def.hidden.includes(o.id) ? { ...o, visibility: false } : o));
  return {
    id: def.id,
    title: def.titleKey,
    titleIsKey: true,
    sourceType: 'synthetic-demo',
    createdAt: nowIso(),
    anatomyObjects: objs,
    notes: [],
    processingStatus: 'ready',
    isDemo: true,
  };
}

export const useCaseStore = create<CaseState>((set, get) => ({
  currentCase: null,
  selectedObjectId: null,
  hoveredObjectId: null,
  isolatedObjectId: null,

  loadDemoCase: (caseId = DEFAULT_CASE_ID) => {
    const prev = get().currentCase;
    if (prev && !prev.isDemo) sceneRegistry.disposeImported();
    const def = DEMO_CASES.find((d) => d.id === caseId) ?? DEMO_CASES[0];
    set({
      currentCase: makeDemoCase(def.id),
      selectedObjectId: def.selected ?? null,
      hoveredObjectId: null,
      isolatedObjectId: null,
    });
    useViewerStore.getState().requestCameraPreset(def.cameraPreset);
  },

  loadImportedCase: (fileName, objects) => {
    set({
      currentCase: {
        id: `LOCAL-${uid().toUpperCase()}`,
        title: fileName,
        titleIsKey: false,
        sourceType: 'imported-3d-model',
        createdAt: nowIso(),
        anatomyObjects: objects,
        notes: [],
        processingStatus: 'ready',
        isDemo: false,
      },
      selectedObjectId: null,
      hoveredObjectId: null,
      isolatedObjectId: null,
    });
    useViewerStore.getState().requestCameraPreset('iso');
  },

  loadEstimatedCase: (params, xray, customTitle) => {
    const at = xray.loadedAt ? new Date(xray.loadedAt) : new Date();
    const time = `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;
    const prev = get().currentCase;
    if (prev && prev.sourceType === 'imported-3d-model') sceneRegistry.disposeImported();
    set({
      currentCase: {
        id: `XR-${uid().toUpperCase()}`,
        // a readable name instead of the file name: "Synthetic sample · OPG" / "X-ray estimate · 14:32"
        title: customTitle || (xray.isSynthetic ? 'cases.xraySample.title' : 'cases.xrayFile.title'),
        titleIsKey: !customTitle,
        titleParams: customTitle ? undefined : { time },
        sourceType: 'xray-estimate',
        createdAt: nowIso(),
        anatomyObjects: buildEstimatedAnatomy(params),
        notes: [],
        processingStatus: 'ready',
        isDemo: false,
        estimate: params,
        xray,
      },
      selectedObjectId: null,
      hoveredObjectId: null,
      isolatedObjectId: null,
    });
    useViewerStore.getState().requestCameraPreset('front');
  },

  renameCase: (title) =>
    set((s) => {
      const c = s.currentCase;
      const v = title.trim();
      if (!c || !v) return s;
      return { currentCase: { ...c, title: v, titleIsKey: false, titleParams: undefined } };
    }),

  updateEstimate: (params) =>
    set((s) => {
      const c = s.currentCase;
      if (!c || c.sourceType !== 'xray-estimate') return s;
      const prevById = new Map(c.anatomyObjects.map((o) => [o.id, o]));
      const objs = buildEstimatedAnatomy(params).map((o) => {
        const p = prevById.get(o.id);
        return p ? { ...o, visibility: p.visibility, opacity: p.opacity, color: p.color } : o;
      });
      const ids = new Set(objs.map((o) => o.id));
      return {
        currentCase: { ...c, estimate: params, anatomyObjects: objs },
        selectedObjectId: s.selectedObjectId && ids.has(s.selectedObjectId) ? s.selectedObjectId : null,
      };
    }),

  clearSession: () => {
    sceneRegistry.disposeImported();
    get().loadDemoCase(DEFAULT_CASE_ID);
  },

  select: (id) => set({ selectedObjectId: id }),
  hover: (id) => {
    if (get().hoveredObjectId !== id) set({ hoveredObjectId: id });
  },

  setVisibility: (id, visible) =>
    set((s) => ({ currentCase: patchObjects(s.currentCase, (o) => (o.id === id ? { ...o, visibility: visible } : o)) })),
  toggleVisibility: (id) =>
    set((s) => ({ currentCase: patchObjects(s.currentCase, (o) => (o.id === id ? { ...o, visibility: !o.visibility } : o)) })),

  setOpacity: (id, opacity) =>
    set((s) => {
      const objs = s.currentCase?.anatomyObjects ?? [];
      const ids = subtreeIds(objs, id);
      const v = Math.min(1, Math.max(0.05, opacity));
      return { currentCase: patchObjects(s.currentCase, (o) => (ids.has(o.id) ? { ...o, opacity: v } : o)) };
    }),

  setColor: (id, color) =>
    set((s) => {
      const objs = s.currentCase?.anatomyObjects ?? [];
      const ids = subtreeIds(objs, id);
      return { currentCase: patchObjects(s.currentCase, (o) => (ids.has(o.id) ? { ...o, color } : o)) };
    }),

  isolate: (id) =>
    set((s) => {
      const objs = s.currentCase?.anatomyObjects ?? [];
      const keep = new Set([...subtreeIds(objs, id), ...ancestorIds(objs, id)]);
      return {
        isolatedObjectId: id,
        selectedObjectId: id,
        currentCase: patchObjects(s.currentCase, (o) => ({ ...o, visibility: keep.has(o.id) })),
      };
    }),

  showAll: () =>
    set((s) => ({ isolatedObjectId: null, currentCase: patchObjects(s.currentCase, (o) => ({ ...o, visibility: true })) })),

  showArch: (arch) =>
    set((s) => ({
      isolatedObjectId: null,
      currentCase: patchObjects(s.currentCase, (o) => ({ ...o, visibility: o.arch === undefined || o.arch === arch })),
    })),

  setVisibleSet: (visibleIds) =>
    set((s) => {
      const vis = new Set(visibleIds);
      return { currentCase: patchObjects(s.currentCase, (o) => ({ ...o, visibility: vis.has(o.id) })) };
    }),

  addNote: (text, objectId = null) =>
    set((s) => {
      if (!s.currentCase || !text.trim()) return s;
      const note: CaseNote = { id: uid(), text: text.trim(), createdAt: nowIso(), objectId };
      return { currentCase: { ...s.currentCase, notes: [...s.currentCase.notes, note] } };
    }),
  removeNote: (noteId) =>
    set((s) =>
      s.currentCase ? { currentCase: { ...s.currentCase, notes: s.currentCase.notes.filter((n) => n.id !== noteId) } } : s,
    ),
}));

/** Convenience selector */
export const selectObjects = (s: CaseState) => s.currentCase?.anatomyObjects ?? [];
