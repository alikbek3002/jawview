import { Link } from 'react-router-dom';

/** JawView mark: stylised dental arch (two arcs) + wordmark. */
export function Logo({ to = '/', compact = false }: { to?: string; compact?: boolean }) {
  return (
    <Link to={to} className="flex items-center gap-2 text-fg no-underline" aria-label="JawView">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M4 8c0 6 3.6 11 8 11s8-5 8-11" stroke="var(--jv-accent)" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M8 7.5c0 3.6 1.8 6.5 4 6.5s4-2.9 4-6.5" stroke="var(--jv-accent-2)" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      {!compact && <span className="text-[15px] font-semibold tracking-tight">JawView</span>}
    </Link>
  );
}
