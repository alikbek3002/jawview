import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link2, Plus, Trash2 } from 'lucide-react';
import { useCaseStore } from '@/stores/caseStore';
import { objectLabel } from '@/features/anatomy/objectLabel';

/** Session-only notes for the current case (kept in caseStore memory, never persisted). */
export function NotesPanel() {
  const { t, i18n } = useTranslation();
  const [text, setText] = useState('');
  const notes = useCaseStore((s) => s.currentCase?.notes ?? null);
  const objects = useCaseStore((s) => s.currentCase?.anatomyObjects ?? null);
  const selected = useCaseStore((s) => s.currentCase?.anatomyObjects.find((o) => o.id === s.selectedObjectId) ?? null);
  const addNote = useCaseStore((s) => s.addNote);
  const removeNote = useCaseStore((s) => s.removeNote);

  const submit = () => {
    if (!text.trim()) return;
    addNote(text, selected?.id ?? null);
    setText('');
  };
  const nameOf = (id: string | null | undefined) => {
    const o = id ? objects?.find((x) => x.id === id) : undefined;
    return o ? objectLabel(o, t) : null;
  };
  const fmt = new Intl.DateTimeFormat(i18n.language === 'kg' ? 'ky' : i18n.language, { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="flex flex-col gap-3 px-3 py-3">
      <div className="flex flex-col gap-1.5">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit();
          }}
          rows={3}
          data-testid="note-input"
          placeholder={t('workspace.notes.placeholder')}
          aria-label={t('workspace.notes.placeholder')}
          className="w-full resize-none rounded-sm border border-line bg-bg-2 px-2 py-1.5 text-[13px] text-fg placeholder:text-fg-3 focus:border-accent focus:outline-none"
        />
        <div className="flex items-center gap-2">
          {selected && (
            <span className="flex min-w-0 items-center gap-1 truncate text-[11px] text-fg-3">
              <Link2 size={11} className="shrink-0" />
              <span className="truncate">{t('workspace.notes.linkTo', { name: objectLabel(selected, t) })}</span>
            </span>
          )}
          <button
            type="button"
            data-testid="note-add"
            disabled={!text.trim()}
            onClick={submit}
            className="ml-auto flex h-7 shrink-0 items-center gap-1 rounded-sm border border-line px-2 text-[12px] text-fg-2 hover:bg-panel-hover hover:text-fg disabled:opacity-40"
          >
            <Plus size={12} />
            {t('workspace.notes.add')}
          </button>
        </div>
      </div>
      <ul className="flex flex-col divide-y divide-line border-y border-line" data-testid="notes-list">
        {(notes ?? []).length === 0 && <li className="py-3 text-[12px] text-fg-3">{t('workspace.notes.empty')}</li>}
        {(notes ?? []).map((n) => (
          <li key={n.id} className="group flex gap-2 py-2" data-testid="note-item">
            <div className="min-w-0 flex-1">
              <p className="text-[13px] break-words whitespace-pre-wrap text-fg">{n.text}</p>
              <p className="mt-0.5 flex gap-2 text-[11px] text-fg-3">
                <span className="tabular-nums">{fmt.format(new Date(n.createdAt))}</span>
                {nameOf(n.objectId) && <span className="truncate">· {nameOf(n.objectId)}</span>}
              </p>
            </div>
            <button
              type="button"
              aria-label={t('workspace.notes.delete')}
              title={t('workspace.notes.delete')}
              onClick={() => removeNote(n.id)}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-fg-3 opacity-60 group-hover:opacity-100 hover:bg-panel-hover hover:text-error"
            >
              <Trash2 size={12} />
            </button>
          </li>
        ))}
      </ul>
      <p className="text-[11px] text-fg-3">{t('workspace.notes.hint')}</p>
    </div>
  );
}

export default NotesPanel;
