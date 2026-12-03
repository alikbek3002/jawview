import { useId } from 'react';
import { Link } from 'react-router-dom';

/** JawView mark: a lit glass tile with the dental arch + wordmark. */
export function Logo({ to = '/', compact = false, wordmarkOnPhone = true }: { to?: string; compact?: boolean; wordmarkOnPhone?: boolean }) {
  // unique gradient ids: a duplicate id inside a hidden copy would blank the tile in Chrome
  const uid = useId().replace(/:/g, '');
  const fill = `jv-logo-fill-${uid}`;
  const shine = `jv-logo-shine-${uid}`;
  return (
    <Link to={to} className="group flex shrink-0 items-center gap-2.5 rounded-md text-fg no-underline" aria-label="JawView">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden className="drop-shadow-[0_2px_10px_rgba(80,140,255,0.45)]">
        <defs>
          <linearGradient id={fill} x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
            <stop stopColor="#7cc4ff" />
            <stop offset="1" stopColor="#3d6bff" />
          </linearGradient>
          <linearGradient id={shine} x1="12" y1="1" x2="12" y2="12" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fff" stopOpacity="0.45" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect x="1" y="1" width="22" height="22" rx="6.5" fill={`url(#${fill})`} />
        <rect x="1" y="1" width="22" height="11" rx="6.5" fill={`url(#${shine})`} />
        <path d="M7 8.5c0 4.4 2.2 7.5 5 7.5s5-3.1 5-7.5" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
      {!compact && (
        <span className={`text-[15.5px] font-semibold tracking-[-0.02em] ${wordmarkOnPhone ? '' : 'max-sm:hidden'}`}>JawView</span>
      )}
    </Link>
  );
}
