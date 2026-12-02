import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Eye, EyeOff, Search } from 'lucide-react';
import type { AnatomyObject } from '@/types/anatomy';
import { useCaseStore, isEffectivelyVisible } from '@/stores/caseStore';
import { STATUS_SWATCH } from '@/features/xray-to-3d/StatusLegend';
import { objectLabel, resetVisibility } from './objectLabel';

function Row({
  o,
  depth,
  childCount,
  expanded,
  onToggleExpand,
  dimmed,
}: {
  o: AnatomyObject;
  depth: number;
  childCount: number;
  expanded: boolean;
  onToggleExpand: () => void;
  dimmed: boolean;
}) {
  const { t } = useTranslation();
  const selected = useCaseStore((s) => s.selectedObjectId === o.id);
  const hovered = useCaseStore((s) => s.hoveredObjectId === o.id);
  const select = useCaseStore((s) => s.select);
  const hover = useCaseStore((s) => s.hover);
  const toggleVisibility = useCaseStore((s) => s.toggleVisibility);
  const label = objectLabel(o, t);
  const hasChildren = childCount > 0;

  return (
    <div
      role="treeitem"
      aria-selected={selected}
      aria-expanded={hasChildren ? expanded : undefined}
      data-testid={`tree-item-${o.id}`}
      onClick={() => select(o.id)}
      onMouseEnter={() => hover(o.id)}
      onMouseLeave={() => hover(null)}
      className={`group flex h-8 cursor-default items-center gap-1.5 pr-1 text-[13px] select-none ${
        selected ? 'bg-accent-strong/25 text-fg' : hovered ? 'bg-panel-hover text-fg' : 'text-fg-2 hover:bg-panel-hover'
      }`}
      style={{ paddingLeft: 8 + depth * 16 }}
    >
      {hasChildren ? (
        <button
          type="button"
          data-testid={`tree-expand-${o.id}`}
          aria-label={expanded ? t('workspace.tree.collapse') : t('workspace.tree.expand')}
          onClick={(e) => {
            e.stopPropagation();
            onToggleExpand();
          }}
          className="flex h-6 w-5 items-center justify-center rounded-sm text-fg-3 hover:text-fg"
        >
          <ChevronRight size={14} className={`transition-transform ${expanded ? 'rotate-90' : ''}`} />
        </button>
      ) : (
        <span className="w-5" />
      )}
      {o.fdiNumber !== undefined && <span className="w-6 text-[12px] text-fg-3 tabular-nums">{o.fdiNumber}</span>}
      <span className={`min-w-0 flex-1 truncate ${dimmed ? 'opacity-50' : ''}`} title={label}>
        {o.fdiNumber !== undefined ? label.replace(`${o.fdiNumber} `, '') : label}
        {hasChildren && <span className="ml-1.5 text-fg-3 tabular-nums">{childCount}</span>}
      </span>
      {o.toothStatus && o.toothStatus !== 'present' && (
        <span data-testid={`tree-status-${o.id}`} className={`h-2.5 w-2.5 shrink-0 rounded-[2px] ${STATUS_SWATCH[o.toothStatus]}`} aria-hidden />
      )}
      <button
        type="button"
        data-testid={`visibility-${o.id}`}
        aria-label={o.visibility ? t('workspace.tree.hide') : t('workspace.tree.show')}
        title={o.visibility ? t('workspace.tree.hide') : t('workspace.tree.show')}
        aria-pressed={o.visibility}
        onClick={(e) => {
          e.stopPropagation();
          toggleVisibility(o.id);
        }}
        className={`flex h-7 w-7 items-center justify-center rounded-sm hover:bg-line ${o.visibility ? 'text-fg-3 group-hover:text-fg-2' : 'text-fg-3/70'}`}
      >
        {o.visibility ? <Eye size={14} /> : <EyeOff size={14} />}
      </button>
    </div>
  );
}

/**
 * Model parts: jaws and tooth groups on top; the 32 teeth sit inside their groups.
 * `collapsedGroups`: start with the groups folded (the workspace sidebar), so the
 * list is four lines, not thirty-six.
 */
export function AnatomyTree({ collapsedGroups = false }: { collapsedGroups?: boolean }) {
  const { t } = useTranslation();
  const objects = useCaseStore((s) => s.currentCase?.anatomyObjects ?? null);
  const selectedId = useCaseStore((s) => s.selectedObjectId);
  const isolate = useCaseStore((s) => s.isolate);
  const showAll = useCaseStore((s) => s.showAll);
  const [query, setQuery] = useState('');
  const [toggled, setToggled] = useState<Record<string, boolean>>({});

  const objs = useMemo(() => objects ?? [], [objects]);
  const children = useMemo(() => {
    const m = new Map<string | null, AnatomyObject[]>();
    for (const o of objs) {
      const k = o.parentId;
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(o);
    }
    return m;
  }, [objs]);

  // the parent of the selected object opens by itself, so a selection is always visible
  const selectedParent = objs.find((o) => o.id === selectedId)?.parentId ?? null;
  const isExpanded = (id: string) => {
    if (id in toggled) return toggled[id];
    return !collapsedGroups || id === selectedParent;
  };

  const q = query.trim().toLowerCase();
  const matches = (o: AnatomyObject) => !q || objectLabel(o, t).toLowerCase().includes(q);

  const rows: { o: AnatomyObject; depth: number }[] = [];
  const walk = (parent: string | null, depth: number) => {
    for (const o of children.get(parent) ?? []) {
      const kids = children.get(o.id) ?? [];
      if (q) {
        const kidMatches = kids.filter(matches);
        if (matches(o) || kidMatches.length) rows.push({ o, depth });
        for (const k of kidMatches) rows.push({ o: k, depth: depth + 1 });
        continue;
      }
      rows.push({ o, depth });
      if (kids.length && isExpanded(o.id)) walk(o.id, depth + 1);
    }
  };
  walk(null, 0);

  return (
    <div className="flex min-h-0 flex-col">
      <h3 className="label px-3 pt-3">{t('workspace.tree.title')}</h3>
      <div className="flex flex-wrap items-center gap-1 px-1.5 py-1.5">
        <button
          type="button"
          data-testid="isolate-btn"
          className="btn btn-ghost btn-sm px-2"
          disabled={!selectedId}
          onClick={() => selectedId && isolate(selectedId)}
          title={t('workspace.tree.isolateHint')}
        >
          {t('workspace.tree.isolate')}
        </button>
        <button type="button" data-testid="show-all-btn" className="btn btn-ghost btn-sm px-2" onClick={showAll}>
          {t('workspace.tree.showAll')}
        </button>
        <button
          type="button"
          data-testid="reset-visibility-btn"
          className="btn btn-ghost btn-sm px-2"
          onClick={resetVisibility}
          title={t('workspace.tree.resetVisibilityHint')}
        >
          {t('workspace.tree.resetVisibility')}
        </button>
      </div>
      <div className="relative mx-3 mb-2">
        <Search size={14} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-fg-3" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('workspace.tree.search')}
          aria-label={t('workspace.tree.search')}
          data-testid="tree-search"
          className="field h-8 pl-8"
        />
      </div>
      <div role="tree" aria-label={t('workspace.tree.title')} className="border-t border-line py-1">
        {rows.length === 0 && <p className="px-3 py-2 text-[13px] text-fg-3">{q ? t('workspace.tree.noMatch') : t('workspace.tree.empty')}</p>}
        {rows.map(({ o, depth }) => (
          <Row
            key={o.id}
            o={o}
            depth={depth}
            childCount={children.get(o.id)?.length ?? 0}
            expanded={!!q || isExpanded(o.id)}
            onToggleExpand={() => setToggled((c) => ({ ...c, [o.id]: !isExpanded(o.id) }))}
            dimmed={!isEffectivelyVisible(objs, o.id)}
          />
        ))}
      </div>
    </div>
  );
}

export default AnatomyTree;
