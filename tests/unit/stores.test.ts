import { beforeEach, describe, expect, it } from 'vitest';
import { useCaseStore, isEffectivelyVisible } from '@/stores/caseStore';
import { useViewerStore } from '@/stores/viewerStore';
import type { AnatomyObject } from '@/types/anatomy';

const objs = () => useCaseStore.getState().currentCase?.anatomyObjects ?? [];
const obj = (id: string) => {
  const o = objs().find((x) => x.id === id);
  if (!o) throw new Error(`object ${id} not found`);
  return o;
};

describe('caseStore', () => {
  beforeEach(() => {
    useCaseStore.getState().loadDemoCase('JV-DEMO-001');
  });

  it('loads JV-DEMO-001 with 36 objects (2 jaws, 2 tooth groups, 32 teeth), all visible', () => {
    const c = useCaseStore.getState().currentCase!;
    expect(c.id).toBe('JV-DEMO-001');
    expect(c.isDemo).toBe(true);
    expect(c.sourceType).toBe('synthetic-demo');
    expect(c.anatomyObjects).toHaveLength(36);
    expect(c.anatomyObjects.filter((o) => o.type === 'tooth')).toHaveLength(32);
    expect(c.anatomyObjects.every((o) => o.visibility)).toBe(true);
    expect(c.anatomyObjects.every((o) => o.isSynthetic && o.source === 'synthetic-demo')).toBe(true);
  });

  it('JV-DEMO-002 hides upper jaw and upper teeth', () => {
    useCaseStore.getState().loadDemoCase('JV-DEMO-002');
    expect(obj('upper-jaw').visibility).toBe(false);
    expect(obj('upper-teeth').visibility).toBe(false);
    expect(obj('lower-jaw').visibility).toBe(true);
    expect(obj('lower-teeth').visibility).toBe(true);
    // upper teeth are effectively hidden through their parent group
    expect(isEffectivelyVisible(objs(), 'tooth-11')).toBe(false);
    expect(isEffectivelyVisible(objs(), 'tooth-36')).toBe(true);
  });

  it('isolate keeps the subtree and the ancestors, hides everything else', () => {
    useCaseStore.getState().isolate('tooth-36');
    const s = useCaseStore.getState();
    expect(s.isolatedObjectId).toBe('tooth-36');
    expect(s.selectedObjectId).toBe('tooth-36');
    expect(obj('tooth-36').visibility).toBe(true);
    expect(obj('lower-teeth').visibility).toBe(true);
    expect(obj('tooth-35').visibility).toBe(false);
    expect(obj('upper-jaw').visibility).toBe(false);
    expect(obj('lower-jaw').visibility).toBe(false);
    expect(isEffectivelyVisible(objs(), 'tooth-36')).toBe(true);

    useCaseStore.getState().isolate('lower-teeth');
    expect(obj('tooth-31').visibility).toBe(true);
    expect(obj('tooth-48').visibility).toBe(true);
    expect(obj('tooth-11').visibility).toBe(false);
  });

  it('showAll restores visibility and clears isolation', () => {
    useCaseStore.getState().isolate('tooth-11');
    useCaseStore.getState().showAll();
    expect(useCaseStore.getState().isolatedObjectId).toBeNull();
    expect(objs().every((o) => o.visibility)).toBe(true);
  });

  it('setOpacity clamps to [0.05, 1] and cascades to children', () => {
    useCaseStore.getState().setOpacity('lower-teeth', 0.4);
    expect(obj('lower-teeth').opacity).toBeCloseTo(0.4);
    expect(obj('tooth-36').opacity).toBeCloseTo(0.4);
    expect(obj('tooth-11').opacity).toBe(1);

    useCaseStore.getState().setOpacity('tooth-36', -3);
    expect(obj('tooth-36').opacity).toBeCloseTo(0.05);
    useCaseStore.getState().setOpacity('tooth-36', 7);
    expect(obj('tooth-36').opacity).toBe(1);
  });

  it('isEffectivelyVisible respects the parent chain', () => {
    useCaseStore.getState().setVisibility('upper-teeth', false);
    expect(obj('tooth-21').visibility).toBe(true);
    expect(isEffectivelyVisible(objs(), 'tooth-21')).toBe(false);
    useCaseStore.getState().toggleVisibility('upper-teeth');
    expect(isEffectivelyVisible(objs(), 'tooth-21')).toBe(true);
  });

  it('adds and removes notes; ignores blank notes', () => {
    const st = useCaseStore.getState();
    st.addNote('  check tooth 36  ', 'tooth-36');
    st.addNote('   ');
    let notes = useCaseStore.getState().currentCase!.notes;
    expect(notes).toHaveLength(1);
    expect(notes[0].text).toBe('check tooth 36');
    expect(notes[0].objectId).toBe('tooth-36');
    useCaseStore.getState().removeNote(notes[0].id);
    notes = useCaseStore.getState().currentCase!.notes;
    expect(notes).toHaveLength(0);
  });

  it('loadImportedCase sets a non-demo case with the given objects', () => {
    const mesh: AnatomyObject = {
      id: 'mesh-0',
      name: 'scan.stl',
      nameIsKey: false,
      type: 'mesh',
      meshReference: 'imported-mesh-0',
      parentId: null,
      visibility: true,
      opacity: 1,
      color: '#cccccc',
      source: 'imported-file',
      isSynthetic: false,
    };
    useCaseStore.getState().loadImportedCase('scan.stl', [mesh]);
    const c = useCaseStore.getState().currentCase!;
    expect(c.isDemo).toBe(false);
    expect(c.sourceType).toBe('imported-3d-model');
    expect(c.title).toBe('scan.stl');
    expect(c.titleIsKey).toBe(false);
    expect(c.anatomyObjects).toHaveLength(1);
    expect(c.anatomyObjects[0].fdiNumber).toBeUndefined();
    expect(useCaseStore.getState().selectedObjectId).toBeNull();
  });
});

describe('viewerStore', () => {
  it('requestCameraPreset increments the nonce even for the same preset', () => {
    const n0 = useViewerStore.getState().cameraRequest.nonce;
    useViewerStore.getState().requestCameraPreset('front');
    expect(useViewerStore.getState().cameraRequest).toEqual({ preset: 'front', nonce: n0 + 1 });
    expect(useViewerStore.getState().cameraPreset).toBe('front');
    useViewerStore.getState().requestCameraPreset('front');
    expect(useViewerStore.getState().cameraRequest.nonce).toBe(n0 + 2);
    useViewerStore.getState().requestCameraPreset('reset');
    expect(useViewerStore.getState().cameraPreset).toBe('iso');
    expect(useViewerStore.getState().cameraRequest.preset).toBe('reset');
  });
});
