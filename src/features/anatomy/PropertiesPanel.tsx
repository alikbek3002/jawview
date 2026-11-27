import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, Focus, MousePointerClick, RotateCcw } from 'lucide-react';
import { useCaseStore } from '@/stores/caseStore';
import { BONE_COLOR, TOOTH_COLOR } from '@/data/demoAnatomy';
import type { AnatomyObject } from '@/types/anatomy';
import { objectName } from './objectLabel';

/** First color seen per case/object, so "Reset color" works for imported meshes too. */
const originalColors = new Map<string, string>();

function originalColor(caseId: string, o: AnatomyObject): string {
  if (o.isSynthetic) return o.type === 'jaw' ? BONE_COLOR : TOOTH_COLOR;
  const k = `${caseId}:${o.id}`;
  if (!originalColors.has(k)) originalColors.set(k, o.color);
  return originalColors.get(k)!;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[88px_1fr] items-center gap-2 py-1.5 text-[13px]">
      <span className="text-[12px] text-fg-3">{label}</span>
      <div className="min-w-0 text-fg">{children}</div>
    </div>
  );
}

export function PropertiesPanel() {
  const { t } = useTranslation();
  const caseId = useCaseStore((s) => s.currentCase?.id ?? '');
  const obj = useCaseStore((s) => s.currentCase?.anatomyObjects.find((o) => o.id === s.selectedObjectId) ?? null);
  const { toggleVisibility, setOpacity, setColor, isolate } = useCaseStore.getState();

  if (!obj) {
    return (
      <div className="flex flex-col items-center gap-2 px-6 py-10 text-center" data-testid="props-empty">
        <MousePointerClick size={18} className="text-fg-3" />
        <p className="text-[13px] text-fg-2">{t('workspace.props.empty')}</p>
        <p className="text-[12px] text-fg-3">{t('workspace.props.emptyHint')}</p>
      </div>
    );
  }

  const orig = originalColor(caseId, obj);
  const btn =
    'flex h-7 items-center gap-1.5 rounded-sm border border-line px-2 text-[12px] text-fg-2 hover:bg-panel-hover hover:text-fg disabled:opacity-40';

  return (
    <div className="px-3 py-3">
      <h3 className="mb-1 truncate text-[14px] font-medium text-fg" data-testid="selected-name" title={objectName(obj, t)}>
        {obj.fdiNumber ? `${obj.fdiNumber} · ` : ''}
        {objectName(obj, t)}
      </h3>
      <div className="divide-y divide-line/60 border-y border-line">
        <Field label={t('workspace.props.type')}>{t(`workspace.props.types.${obj.type}`)}</Field>
        {obj.fdiNumber !== undefined && (
          <Field label={t('workspace.props.fdi')}>
            <span className="font-mono tabular-nums">{obj.fdiNumber}</span>
          </Field>
        )}
        <Field label={t('workspace.props.source')}>{t(`workspace.props.sources.${obj.source}`)}</Field>
        <Field label={t('workspace.props.synthetic')}>{obj.isSynthetic ? t('workspace.props.yes') : t('workspace.props.no')}</Field>
        <Field label={t('workspace.props.visible')}>
          <button
            type="button"
            data-testid="props-visibility"
            aria-pressed={obj.visibility}
            onClick={() => toggleVisibility(obj.id)}
            className="flex items-center gap-1.5 text-[12px] text-fg-2 hover:text-fg"
          >
            {obj.visibility ? <Eye size={13} /> : <EyeOff size={13} />}
            {obj.visibility ? t('workspace.props.yes') : t('workspace.props.no')}
          </button>
        </Field>
        <Field label={t('workspace.props.opacity')}>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={obj.opacity}
              data-testid="opacity-slider"
              aria-label={t('workspace.props.opacity')}
              onChange={(e) => setOpacity(obj.id, Number(e.target.value))}
              className="h-1 min-w-0 flex-1"
            />
            <span className="w-9 text-right font-mono text-[11px] text-fg-2 tabular-nums">{Math.round(obj.opacity * 100)}%</span>
          </div>
        </Field>
        <Field label={t('workspace.props.color')}>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={obj.color}
              data-testid="color-picker"
              aria-label={t('workspace.props.color')}
              onChange={(e) => setColor(obj.id, e.target.value)}
              className="h-6 w-8 cursor-pointer rounded-sm border border-line bg-transparent p-0"
            />
            <span className="font-mono text-[11px] text-fg-2 uppercase">{obj.color}</span>
            <button
              type="button"
              data-testid="color-reset"
              disabled={obj.color.toLowerCase() === orig.toLowerCase()}
              onClick={() => setColor(obj.id, orig)}
              title={t('workspace.props.resetColor')}
              aria-label={t('workspace.props.resetColor')}
              className="ml-auto flex h-6 w-6 items-center justify-center rounded-sm text-fg-3 hover:bg-panel-hover hover:text-fg disabled:opacity-30"
            >
              <RotateCcw size={12} />
            </button>
          </div>
        </Field>
      </div>
      <div className="mt-3 flex gap-1">
        <button type="button" className={btn} data-testid="props-isolate" onClick={() => isolate(obj.id)}>
          <Focus size={12} />
          {t('workspace.props.isolate')}
        </button>
      </div>
    </div>
  );
}

export default PropertiesPanel;
