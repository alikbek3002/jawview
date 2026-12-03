import { useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, RotateCcw } from 'lucide-react';
import { useCaseStore } from '@/stores/caseStore';
import { BONE_COLOR, TOOTH_COLOR, toothKind } from '@/data/demoAnatomy';
import { ESTIMATE_LIMITS } from '@/data/defaultEstimate';
import type { AnatomyObject, CaseNote } from '@/types/anatomy';
import type { ToothStatus } from '@/types/xray';
import { xraySession } from '@/services/xraySession';
import { BRUSHES, useXrayEditor } from '@/features/xray-to-3d/xrayEditorStore';
import { hasEstimateInMemory, syncEstimateCase } from '@/features/xray-to-3d/estimateCase';
import { WordSlider, degFmt, mulFmt } from '@/features/xray-to-3d/WordSlider';
import { objectName } from './objectLabel';

/** First color seen per case/object, so "Reset color" works for imported meshes too. */
const originalColors = new Map<string, string>();
const NO_NOTES: CaseNote[] = [];

function originalColor(caseId: string, o: AnatomyObject): string {
  if (o.isSynthetic || o.source === 'xray-estimate') return o.type === 'jaw' ? BONE_COLOR : TOOTH_COLOR;
  const k = `${caseId}:${o.id}`;
  if (!originalColors.has(k)) originalColors.set(k, o.color);
  return originalColors.get(k)!;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_1fr] items-center gap-2 py-2 text-[13px]">
      <span className="text-fg-3">{label}</span>
      <div className="min-w-0 text-fg">{children}</div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h4 className="label mt-5 mb-2">{children}</h4>;
}

/** Status, root and tilt of an estimated tooth — editable here while the X-ray is in memory. */
function XrayToothSection({ fdi }: { fdi: number }) {
  const { t } = useTranslation();
  useSyncExternalStore(xraySession.subscribe, xraySession.get, xraySession.get);
  const tooth = useXrayEditor((s) => s.params.teeth[fdi]);
  const caseTooth = useCaseStore((s) => s.currentCase?.estimate?.teeth[fdi]);
  const editable = hasEstimateInMemory();
  const src = editable ? tooth : caseTooth;
  if (!src) return null;

  const apply = (fn: () => void) => {
    fn();
    syncEstimateCase();
  };
  const ed = useXrayEditor.getState();

  return (
    <div data-testid="props-xray-tooth">
      <SectionTitle>{t('workspace.props.byXray')}</SectionTitle>
      <div className="grid grid-cols-2 gap-1">
        {BRUSHES.map((s: ToothStatus) => (
          <button
            key={s}
            type="button"
            data-testid={`props-status-${s}`}
            aria-pressed={src.status === s}
            disabled={!editable}
            onClick={() => apply(() => ed.setToothStatus(fdi, s))}
            className="btn btn-sm btn-toggle truncate"
          >
            {t(`xray.status.${s}`)}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-[12px] text-fg-3">
        {t('xray.origin.label')}: <span className="text-fg-2">{t(`xray.origin.${src.origin}`)}</span>
      </p>
      {src.status !== 'missing' && (
        <div className="mt-1">
          <WordSlider
            label={t('xray.params.rootScale')}
            value={src.rootScale}
            min={ESTIMATE_LIMITS.rootScale[0]}
            max={ESTIMATE_LIMITS.rootScale[1]}
            step={0.01}
            neutral={1}
            words={[t('xray.words.root.less'), t('xray.words.template'), t('xray.words.root.more')]}
            format={mulFmt}
            onChange={(v) => editable && apply(() => ed.patchTooth(fdi, { rootScale: v }))}
            testId="props-root-scale"
          />
          <WordSlider
            label={t('xray.params.tilt')}
            value={src.tiltDeg}
            min={ESTIMATE_LIMITS.tiltDeg[0]}
            max={ESTIMATE_LIMITS.tiltDeg[1]}
            step={1}
            neutral={0}
            words={[t('xray.words.tilt.less'), t('xray.words.tilt.none'), t('xray.words.tilt.more')]}
            format={degFmt}
            onChange={(v) => editable && apply(() => ed.patchTooth(fdi, { tiltDeg: v }))}
            testId="props-tilt"
          />
        </div>
      )}
      {!editable && <p className="mt-1 text-[12px] text-fg-3">{t('workspace.props.xrayReadOnly')}</p>}
      <Link to="/xray" className="btn btn-sm mt-2">
        {t('workspace.props.showOnXray')}
      </Link>
    </div>
  );
}

function ToothNote({ objectId }: { objectId: string }) {
  const { t } = useTranslation();
  const notes = useCaseStore((s) => s.currentCase?.notes ?? NO_NOTES);
  const addNote = useCaseStore((s) => s.addNote);
  const [text, setText] = useState('');
  const mine = notes.filter((n) => n.objectId === objectId);
  return (
    <div>
      <SectionTitle>{t('workspace.props.toothNote')}</SectionTitle>
      {mine.length > 0 && (
        <ul className="mb-2 space-y-1 border-l-2 border-line-strong pl-2.5 text-[13px] text-fg-2" data-testid="props-notes">
          {mine.map((n) => (
            <li key={n.id}>{n.text}</li>
          ))}
        </ul>
      )}
      <form
        className="flex gap-1"
        onSubmit={(e) => {
          e.preventDefault();
          addNote(text, objectId);
          setText('');
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('workspace.props.toothNotePlaceholder')}
          data-testid="props-note-input"
          className="field h-8 flex-1"
        />
        <button type="submit" data-testid="props-note-add" disabled={!text.trim()} className="btn btn-sm h-8 shrink-0">
          {t('workspace.notes.add')}
        </button>
      </form>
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
      <div className="m-3 rounded-md border border-dashed border-line-strong px-4 py-6 text-center" data-testid="props-empty">
        <p className="text-[14px] text-fg">{t('workspace.props.empty')}</p>
        <p className="mt-1 text-[13px] text-fg-3">{t('workspace.props.emptyHint')}</p>
      </div>
    );
  }

  const orig = originalColor(caseId, obj);
  const btn = 'btn btn-sm';
  const isXrayTooth = obj.source === 'xray-estimate' && obj.fdiNumber !== undefined;
  const kindKey = obj.fdiNumber ? `anatomy.tooth.${toothKind(obj.fdiNumber)}` : null;

  return (
    <div className="px-3 py-3">
      <p className="text-[12px] text-fg-3">{t('workspace.props.selected')}</p>
      <h3 className="truncate text-[18px] font-semibold text-fg" data-testid="selected-name" title={objectName(obj, t)}>
        {obj.fdiNumber ? `${t('patient.tooth')} ${obj.fdiNumber}` : objectName(obj, t)}
        {obj.fdiNumber && kindKey && <span className="ml-1.5 text-[14px] font-normal text-fg-2">· {objectName(obj, t)}</span>}
      </h3>

      {isXrayTooth && obj.fdiNumber !== undefined && <XrayToothSection fdi={obj.fdiNumber} />}

      <SectionTitle>{t('workspace.props.view')}</SectionTitle>
      <div className="divide-y divide-line border-y border-line">
        <Field label={t('workspace.props.visible')}>
          <button
            type="button"
            data-testid="props-visibility"
            aria-pressed={obj.visibility}
            onClick={() => toggleVisibility(obj.id)}
            className="btn btn-ghost btn-sm -ml-2.5"
          >
            {obj.visibility ? <Eye size={14} /> : <EyeOff size={14} />}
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
            <span className="w-10 text-right text-[12px] text-fg-2 tabular-nums">{Math.round(obj.opacity * 100)}%</span>
          </div>
        </Field>
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        <button type="button" className={btn} data-testid="props-isolate" onClick={() => isolate(obj.id)} title={t('workspace.tree.isolateHint')}>
          {t('workspace.props.isolate')}
        </button>
        <Link to="/patient" className={btn} data-testid="props-patient">
          {t('workspace.props.showPatient')}
        </Link>
      </div>

      <ToothNote objectId={obj.id} />

      <details className="mt-5 rounded-md border border-line" data-testid="props-details">
        <summary className="cursor-pointer px-3 py-2 text-[13px] text-fg-2 select-none hover:text-fg">{t('workspace.props.details')}</summary>
        <div className="divide-y divide-line border-t border-line px-3">
          <Field label={t('workspace.props.type')}>{t(`workspace.props.types.${obj.type}`)}</Field>
          {obj.fdiNumber !== undefined && (
            <Field label={t('workspace.props.fdi')}>
              <span className="tabular-nums">{obj.fdiNumber}</span>
            </Field>
          )}
          <Field label={t('workspace.props.source')}>{t(`workspace.props.sources.${obj.source}`)}</Field>
          <Field label={t('workspace.props.synthetic')}>{obj.isSynthetic ? t('workspace.props.yes') : t('workspace.props.no')}</Field>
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
              <span className="text-[12px] text-fg-3 uppercase">{obj.color}</span>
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
      </details>
    </div>
  );
}

export default PropertiesPanel;
