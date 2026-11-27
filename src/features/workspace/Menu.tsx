import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

/** Minimal dropdown: click to open, outside click / Esc closes. */
export function Menu({
  label,
  icon,
  testId,
  align = 'left',
  children,
}: {
  label: ReactNode;
  icon?: ReactNode;
  testId?: string;
  align?: 'left' | 'right';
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
        className={`flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sm px-2 text-[13px] hover:bg-panel-hover hover:text-fg ${
          open ? 'bg-panel-hover text-fg' : 'text-fg-2'
        }`}
      >
        {icon}
        <span className="hidden min-[1400px]:inline">{label}</span>
        <ChevronDown size={12} className="text-fg-3" />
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

export function MenuSeparator() {
  return <div className="my-1 h-px bg-line" role="separator" />;
}
