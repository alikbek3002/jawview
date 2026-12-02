import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronRight, Eye, EyeOff, Focus, RotateCcw, Search, Layers } from 'lucide-react';
import type { AnatomyObject } from '@/types/anatomy';
import { useCaseStore, isEffectivelyVisible } from '@/stores/caseStore';
import { objectLabel, resetVisibility } from './objectLabel';

function Row({
  o,
  depth,
  hasChildren,
  expanded,
  onToggleExpand,
  dimmed,
}: {
  o: AnatomyObject;
  depth: number;
  hasChildren: boolean;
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

  return (
    <div
      role="treeitem"
      aria-selected={selected}
      aria-expanded={hasChildren ? expanded : undefined}
      data-testid={`tree-item-${o.id}`}
      onClick={() => select(o.id)}
      onMouseEnter={() => hover(o.id)}
      onMouseLeave={() => hover(null)}
      className={`group flex h-7 cursor-default items-center gap-1 pr-1 text-[13px] select-none ${
        selected ? 'bg-accent/15 text-fg' : hovered ? 'bg-panel-hover text-fg' : 'text-fg-2 hover:bg-panel-hover'
      }`}
      style={{ paddingLeft: 6 + depth * 14 }}
    >
      {hasChildren ? (
        <button
          type="button"
          aria-label={label}
          onClick={(e) => {
            e.stopPropagation();
            onToggleExpand();
          }}
          className="flex h-5 w-4 items-center justify-center text-fg-3 hover:text-fg"
        >
          {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        </button>
      ) : (
        <span className="w-4" />
      )}
      {o.fdiNumber !== undefined && (
        <span className="w-6 font-mono text-[11px] text-fg-3 tabular-nums">{o.fdiNumber}</span>
      )}
      <span className={`min-w-0 flex-1 truncate ${dimmed ? 'opacity-45' : ''}`} title={label}>
        {o.fdiNumber !== undefined ? label.replace(`${o.fdiNumber} `, '') : label}
      </span>
      {o.toothStatus && o.toothStatus !== 'present' && (
        <span
          data-testid={`tree-status-${o.id}`}
          className={`h-2 w-2 shrink-0 rounded-full ${o.toothStatus === 'implant' ? 'bg-accent-2' : 'bg-warn'}`}
          aria-hidden
        />
      )}
      <button
        type="button"
        data-testid={`visibility-${o.id}`}
        aria-label={o.visibility ? t('workspace.tree.hide') : t('workspace.tree.show')}
        aria-pressed={o.visibility}
        onClick={(e) => {
          e.stopPropagation();
          toggleVisibility(o.id);
        }}
        className={`flex h-6 w-6 items-center justify-center rounded-sm hover:bg-line/60 ${
          o.visibility ? 'text-fg-3 group-hover:text-fg-2' : 'text-fg-3/60'
        }`}
      >
        {o.visibility ? <Eye size={13} /> : <EyeOff size={13} />}
      </button>
    </div>
  );
}

export function AnatomyTree() {
  const { t } = useTranslation();
  const objects = useCaseStore((s) => s.currentCase?.anatomyObjects ?? null);
  const selectedId = useCaseStore((s) => s.selectedObjectId);
  const isolate = useCaseStore((s) => s.isolate);
  const showAll = useCaseStore((s) => s.showAll);
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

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
      if (kids.length && !collapsed[o.id]) walk(o.id, depth + 1);
    }
  };
  walk(null, 0);

  const btn =
    'flex h-7 items-center gap-1.5 rounded-sm border border-line px-2 text-[12px] text-fg-2 hover:bg-panel-hover hover:text-fg disabled:opacity-40 disabled:hover:bg-transparent';

  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex items-center gap-1 px-3 pt-3 pb-2">
        <div className="relative flex-1">
          <Search size={12} className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-fg-3" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('workspace.tree.search')}
            aria-label={t('workspace.tree.search')}
            data-testid="tree-search"
            className="h-7 w-full rounded-sm border border-line bg-bg-2 pr-2 pl-7 text-[12px] text-fg placeholder:text-fg-3 focus:border-accent focus:outline-none"
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-1 px-3 pb-2">
        <button type="button" data-testid="isolate-btn" className={btn} disabled={!selectedId} onClick={() => selectedId && isolate(selectedId)}>
          <Focus size={12} />
          {t('workspace.tree.isolate')}
        </button>
        <button type="button" data-testid="show-all-btn" className={btn} onClick={showAll}>
          <Layers size={12} />
          {t('workspace.tree.showAll')}
        </button>
        <button type="button" data-testid="reset-visibility-btn" className={btn} onClick={resetVisibility} title={t('workspace.tree.resetVisibilityHint')}>
          <RotateCcw size={12} />
          {t('workspace.tree.resetVisibility')}
        </button>
      </div>
      <div role="tree" aria-label={t('workspace.tabs.anatomy')} className="border-y border-line py-1">
        {rows.length === 0 && (
          <p className="px-3 py-2 text-[12px] text-fg-3">{q ? t('workspace.tree.noMatch') : t('workspace.tree.empty')}</p>
        )}
        {rows.map(({ o, depth }) => (
          <Row
            key={o.id}
            o={o}
            depth={depth}
            hasChildren={(children.get(o.id)?.length ?? 0) > 0}
            expanded={!!q || !collapsed[o.id]}
            onToggleExpand={() => setCollapsed((c) => ({ ...c, [o.id]: !c[o.id] }))}
            dimmed={!isEffectivelyVisible(objs, o.id)}
          />
        ))}
      </div>
    </div>
  );
}

export default AnatomyTree;
