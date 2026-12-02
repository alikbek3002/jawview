import { describe, expect, it, beforeEach } from 'vitest';
import { languageFromTag, setLanguage, storedLanguage } from '@/i18n';
import { useCaseStore } from '@/stores/caseStore';
import { useViewerStore } from '@/stores/viewerStore';
import { defaultEstimate } from '@/data/defaultEstimate';
import { estimateChanges, changeTarget } from '@/features/workspace/changes';
import { effectiveOpacity, ROOTS_BONE_OPACITY } from '@/features/viewer3d/anatomySync';
import { buildSyntheticJaw } from '@/engines/geometry/syntheticJaw';

describe('interface language', () => {
  it('maps system tags: ru → ru, ky → kg, anything else → en', () => {
    expect(languageFromTag('ru-RU')).toBe('ru');
    expect(languageFromTag('ky-KG')).toBe('kg');
    expect(languageFromTag('ky')).toBe('kg');
    expect(languageFromTag('en-US')).toBe('en');
    expect(languageFromTag('de-DE')).toBe('en');
    expect(languageFromTag(undefined)).toBe('en');
  });

  it('remembers an explicit choice and forgets it for "as in the system"', () => {
    setLanguage('kg');
    expect(storedLanguage()).toBe('kg');
    setLanguage(null);
    expect(storedLanguage()).toBeNull();
  });
});

describe('estimate case', () => {
  beforeEach(() => {
    const p = defaultEstimate();
    p.teeth[46] = { ...p.teeth[46], status: 'implant', origin: 'manual' };
    p.teeth[16] = { ...p.teeth[16], status: 'crown', origin: 'manual' };
    p.teeth[47] = { ...p.teeth[47], status: 'missing', origin: 'manual' };
    p.teeth[25] = { ...p.teeth[25], status: 'missing', origin: 'manual' };
    useCaseStore.getState().loadEstimatedCase(p, { fileName: 'opg.png', width: 10, height: 5, isSynthetic: false, loadedAt: '2026-12-02T09:05:00' });
  });

  it('is named by time, not by file name, and can be renamed', () => {
    const c = useCaseStore.getState().currentCase!;
    expect(c.titleIsKey).toBe(true);
    expect(c.title).toBe('cases.xrayFile.title');
    expect(c.titleParams).toEqual({ time: '09:05' });
    useCaseStore.getState().renameCase('  Patient A  ');
    expect(useCaseStore.getState().currentCase!.title).toBe('Patient A');
    expect(useCaseStore.getState().currentCase!.titleIsKey).toBe(false);
  });

  it('lists changes implants → crowns → missing, missing teeth point at a gap marker', () => {
    const list = estimateChanges(useCaseStore.getState().currentCase!.estimate);
    expect(list.map((c) => `${c.status}:${c.fdi}`)).toEqual(['implant:46', 'crown:16', 'missing:25', 'missing:47']);
    expect(changeTarget(list[0])).toBe('tooth-46');
    expect(changeTarget(list[2])).toBe('gap-25');
  });

  it('builds a hidden gap marker for every missing tooth', () => {
    const jaw = buildSyntheticJaw(useCaseStore.getState().currentCase!.estimate);
    expect([...jaw.gaps.keys()].sort()).toEqual(['gap-25', 'gap-47']);
    expect(jaw.gaps.get('gap-47')!.visible).toBe(false);
    expect(jaw.meshes.has('tooth-47')).toBe(false);
    jaw.dispose();
  });

  it('"Roots" caps bone opacity, teeth stay as they are', () => {
    const objs = useCaseStore.getState().currentCase!.anatomyObjects;
    const jaw = objs.find((o) => o.id === 'lower-jaw')!;
    const tooth = objs.find((o) => o.id === 'tooth-46')!;
    expect(effectiveOpacity(jaw, { showRoots: true })).toBe(ROOTS_BONE_OPACITY);
    expect(effectiveOpacity(jaw, { showRoots: false })).toBe(1);
    expect(effectiveOpacity(tooth, { showRoots: true })).toBe(1);
  });

  it('grid and axes are off by default', () => {
    expect(useViewerStore.getState().showGrid).toBe(false);
    expect(useViewerStore.getState().showAxes).toBe(false);
  });
});
