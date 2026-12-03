import { Link } from 'react-router-dom';

/** JawView mark: a single-colour dental arch + wordmark. */
export function Logo({ to = '/', compact = false, wordmarkOnPhone = true }: { to?: string; compact?: boolean; wordmarkOnPhone?: boolean }) {
  return (
    <Link to={to} className="flex shrink-0 items-center gap-2 rounded-sm text-fg no-underline" aria-label="JawView">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
        <rect x="1.5" y="1.5" width="21" height="21" rx="5" fill="var(--jv-accent-strong)" />
        <path d="M7 8.5c0 4.4 2.2 7.5 5 7.5s5-3.1 5-7.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {!compact && <span className={`text-[15px] font-semibold ${wordmarkOnPhone ? '' : 'max-sm:hidden'}`}>JawView</span>}
    </Link>
  );
}
