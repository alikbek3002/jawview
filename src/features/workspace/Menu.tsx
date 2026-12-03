import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Minimal dropdown: click to open, outside click / Esc closes. Text items, no decorative icons. */
export function Menu({
  label,
  icon,
  testId,
  align = 'left',
  showLabel = false,
  iconOnly = false,
  trailing,
  children,
}: {
  label: string;
  icon?: ReactNode;
  testId?: string;
  align?: 'left' | 'right';
  /** show the text label on the button */
  showLabel?: boolean;
  /** square icon button (label goes to aria-label / tooltip) */
  iconOnly?: boolean;
  trailing?: ReactNode;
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
        aria-label={label}
        title={iconOnly ? label : undefined}
        onClick={() => setOpen((v) => !v)}
        className={`btn ${iconOnly ? 'btn-icon' : ''} ${open ? 'bg-panel-hover' : ''}`}
      >
        {icon}
        {showLabel && !iconOnly && <span>{label}</span>}
        {trailing}
      </button>
      {open && (
        <div
          role="menu"
          className={`absolute top-full z-40 mt-1 max-w-[320px] min-w-[240px] rounded-lg border border-line-strong bg-panel py-1 shadow-lg ${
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
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  hint?: string;
  testId?: string;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      data-testid={testId}
      disabled={disabled}
      aria-current={active || undefined}
      onClick={onClick}
      className={`flex w-full items-start gap-2 px-3 py-2 text-left text-[13px] disabled:cursor-not-allowed ${
        disabled ? 'text-fg-3' : 'text-fg hover:bg-panel-hover'
      }`}
    >
      <span className="min-w-0 flex-1">
        {children}
        {hint && <span className="mt-0.5 block text-[12px] leading-snug text-fg-3">{hint}</span>}
      </span>
      {active && <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden />}
    </button>
  );
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <p className="px-3 pt-2 pb-1 text-[12px] font-semibold text-fg-3">{children}</p>;
}

export function MenuSeparator({ className = '' }: { className?: string }) {
  return <div className={`my-1 h-px bg-line ${className}`} role="separator" />;
}
