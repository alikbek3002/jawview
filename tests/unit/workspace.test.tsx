import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@/i18n';
import { useCaseStore } from '@/stores/caseStore';
import { DentalChart } from '@/features/dental-chart/DentalChart';
import { AnatomyTree } from '@/features/anatomy/AnatomyTree';
import { PropertiesPanel } from '@/features/anatomy/PropertiesPanel';
import { NotesPanel } from '@/features/case-notes/NotesPanel';
import type { AnatomyObject } from '@/types/anatomy';

const obj = (id: string) => useCaseStore.getState().currentCase!.anatomyObjects.find((o) => o.id === id)!;

describe('workspace panels', () => {
  beforeEach(() => {
    useCaseStore.getState().loadDemoCase('JV-DEMO-001');
    useCaseStore.getState().select(null);
  });
  afterEach(cleanup);

  it('dental chart click selects the tooth', () => {
    render(<DentalChart />);
    fireEvent.click(screen.getByTestId('chart-tooth-36'));
    expect(useCaseStore.getState().selectedObjectId).toBe('tooth-36');
    expect(screen.getByTestId('chart-tooth-36').getAttribute('aria-pressed')).toBe('true');
  });

  it('dental chart is disabled for imported meshes (never auto-mapped)', () => {
    const mesh: AnatomyObject = {
      id: 'mesh-0', name: 'Mesh_0', nameIsKey: false, type: 'mesh', meshReference: 'mesh-0', parentId: null,
      visibility: true, opacity: 1, color: '#cccccc', source: 'imported-file', isSynthetic: false,
    };
    useCaseStore.getState().loadImportedCase('scan.stl', [mesh]);
    render(<DentalChart />);
    expect(screen.getByTestId('chart-unmapped')).toBeTruthy();
    expect((screen.getByTestId('chart-tooth-11') as HTMLButtonElement).disabled).toBe(true);
  });

  it('tree visibility toggle hides the object and isolate/show all work', () => {
    render(<AnatomyTree />);
    fireEvent.click(screen.getByTestId('visibility-lower-jaw'));
    expect(obj('lower-jaw').visibility).toBe(false);
    fireEvent.click(screen.getByTestId('tree-item-tooth-11'));
    expect(useCaseStore.getState().selectedObjectId).toBe('tooth-11');
    fireEvent.click(screen.getByTestId('isolate-btn'));
    expect(obj('upper-jaw').visibility).toBe(false);
    expect(obj('tooth-11').visibility).toBe(true);
    fireEvent.click(screen.getByTestId('show-all-btn'));
    expect(obj('upper-jaw').visibility).toBe(true);
  });

  it('properties opacity slider updates the store', () => {
    useCaseStore.getState().select('tooth-21');
    render(
      <MemoryRouter>
        <PropertiesPanel />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('selected-name').textContent).toContain('21');
    fireEvent.change(screen.getByTestId('opacity-slider'), { target: { value: '0.4' } });
    expect(obj('tooth-21').opacity).toBeCloseTo(0.4);
  });

  it('estimate teeth carry their status: the chart colours it, the tree names an implant', async () => {
    const { defaultEstimate } = await import('@/data/defaultEstimate');
    const p = defaultEstimate();
    p.teeth[46] = { ...p.teeth[46], status: 'implant', origin: 'manual' };
    p.teeth[47] = { ...p.teeth[47], status: 'missing', origin: 'manual' };
    useCaseStore.getState().loadEstimatedCase(p, { fileName: 'x.png', width: 10, height: 5, isSynthetic: true });
    render(<DentalChart />);
    expect(screen.getByTestId('chart-tooth-46').getAttribute('data-status')).toBe('implant');
    expect(screen.getByTestId('chart-tooth-47').getAttribute('data-status')).toBe('missing');
    cleanup();
    render(<AnatomyTree />);
    expect(screen.getByTestId('tree-item-tooth-46').textContent).toMatch(/Implant/);
    expect(screen.getByTestId('tree-status-tooth-46')).toBeTruthy();
    expect(useCaseStore.getState().currentCase!.titleIsKey).toBe(true);
  });

  it('notes can be added and removed', () => {
    render(<NotesPanel />);
    fireEvent.change(screen.getByTestId('note-input'), { target: { value: 'Check occlusion view' } });
    fireEvent.click(screen.getByTestId('note-add'));
    expect(useCaseStore.getState().currentCase!.notes).toHaveLength(1);
    const item = screen.getByTestId('note-item');
    fireEvent.click(within(item).getByRole('button'));
    expect(useCaseStore.getState().currentCase!.notes).toHaveLength(0);
  });
});
