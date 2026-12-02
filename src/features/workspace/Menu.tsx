import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

/** Minimal dropdown: click to open, outside click / Esc closes. */
export function Menu({
  label,
  icon,
  testId,
  align = 'left',
  showLabel = false,
  chevron = true,
  children,
}: {
  label: ReactNode;
  icon?: ReactNode;
  testId?: string;
  align?: 'left' | 'right';
  /** always show the text label (otherwise only on wide screens) */
  showLabel?: boolean;
  chevron?: boolean;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        data-testid={testId}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={typeof label === 'string' ? label : undefined}
        title={typeof label === 'string' ? label : undefined}
        onClick={() => setOpen((v) => !v)}
        className={`flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-line px-2.5 text-[13px] whitespace-nowrap hover:bg-panel-hover hover:text-fg ${
          open ? 'bg-panel-hover text-fg' : 'text-fg-2'
        }`}
      >
        {icon}
        {showLabel ? <span>{label}</span> : <span className="sr-only">{label}</span>}
        {chevron && <ChevronDown size={12} className="text-fg-3" />}
      </button>
      {open && (
        <div
          role="menu"
          className={`absolute top-full z-40 mt-1 min-w-[240px] rounded-md border border-line bg-panel py-1 shadow-xl ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function MenuItem({
  children,
  onClick,
  disabled,
  hint,
  testId,
  active,
  icon,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  hint?: string;
  testId?: string;
  active?: boolean;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      data-testid={testId}
      disabled={disabled}
      title={hint}
      onClick={onClick}
      className={`flex w-full items-start gap-2 px-3 py-1.5 text-left text-[13px] disabled:cursor-not-allowed ${
        disabled ? 'text-fg-3' : active ? 'text-accent hover:bg-panel-hover' : 'text-fg hover:bg-panel-hover'
      }`}
    >
      {icon && <span className="mt-0.5 shrink-0 text-fg-3">{icon}</span>}
      <span className="min-w-0 flex-1">
        {children}
        {hint && <span className="mt-0.5 block text-[11px] leading-snug text-fg-3">{hint}</span>}
      </span>
    </button>
  );
}

export function MenuLabel({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return (
    <p className="flex items-center gap-1.5 px-3 pt-1.5 pb-0.5 text-[10.5px] font-semibold tracking-wider text-fg-3 uppercase">
      {icon}
      {children}
    </p>
  );
}

export function MenuSeparator() {
  return <div className="my-1 h-px bg-line" role="separator" />;
}
