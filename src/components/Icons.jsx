export const ICON_PATHS = {
  home: <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </>
  ),
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  book: <path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z" />,
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
    </>
  ),
  flame: <path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z" />,
  bolt: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
  check: <path d="M5 12.5l4.5 4.5L19 7" />,
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  bookmark: <path d="M6 3h12v18l-6-4-6 4z" />,
  logout: (
    <>
      <path d="M9 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
      <path d="M16 17l5-5-5-5M21 12H9" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  ext: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
  eye: (
    <>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  award: (
    <>
      <circle cx="12" cy="9" r="6" />
      <path d="M8.5 14L7 22l5-3 5 3-1.5-8" />
    </>
  ),
  chev: <path d="M6 9l6 6 6-6" />,
  flag: <path d="M6 21V4M6 5h11l-2 4 2 4H6" />,
  steps: <path d="M4 20h5v-5h5v-5h6" />,
  code: <path d="M9 8l-5 4 5 4M15 8l5 4-5 4" />,
  grid: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1" />
      <rect x="13" y="4" width="7" height="7" rx="1" />
      <rect x="4" y="13" width="7" height="7" rx="1" />
      <rect x="13" y="13" width="7" height="7" rx="1" />
    </>
  ),
  seven: <path d="M6 6h12l-7 13" />,
};

export function Icon({ name, className = '' }) {
  return (
    <svg className={className ? `i ${className}` : 'i'} viewBox="0 0 24 24" aria-hidden="true">
      {ICON_PATHS[name]}
    </svg>
  );
}

export function Logo({ size, color = 'url(#lqg)' }) {
  return (
    <svg
      className="logo"
      width={size}
      height={size}
      viewBox="170 170 1130 1130"
      aria-hidden="true"
    >
      <circle cx="735" cy="735" r="515" fill="none" stroke={color} strokeWidth="66" />
      <path
        fill={color}
        d="M405 483H860L795 568H492V683H700L640 768H492V1155L405 1085Z"
      />
      <path
        fill={color}
        d="M540 973L762 678L845 775L1063 477V973H978V733L845 913L762 780L645 973Z"
      />
    </svg>
  );
}

export function Illustration({ kind }) {
  return (
    <svg width="120" height="84" viewBox="0 0 120 84" fill="none" aria-hidden="true">
      {kind === 'build' && (
        <>
          <rect
            x="14"
            y="10"
            width="92"
            height="62"
            rx="8"
            stroke="var(--line)"
            strokeWidth="2.5"
            fill="var(--surface)"
          />
          <path d="M14 26h92" stroke="var(--line)" strokeWidth="2.5" />
          <circle cx="24" cy="18" r="2.5" fill="var(--line)" />
          <circle cx="33" cy="18" r="2.5" fill="var(--line)" />
          <path
            d="M48 44l-8 8 8 8M72 44l8 8-8 8"
            stroke="var(--accent)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {kind === 'path' && (
        <>
          <path
            d="M18 62C40 62 40 26 62 26S84 62 104 22"
            stroke="var(--line)"
            strokeWidth="3"
            strokeDasharray="2 8"
            strokeLinecap="round"
          />
          <circle cx="18" cy="62" r="9" fill="var(--accent)" />
          <circle
            cx="62"
            cy="26"
            r="9"
            fill="var(--surface)"
            stroke="var(--accent)"
            strokeWidth="3"
          />
          <circle cx="104" cy="22" r="9" fill="var(--surface)" stroke="var(--line)" strokeWidth="3" />
        </>
      )}
      {kind === 'saved' && (
        <>
          <path
            d="M40 8h40v62L60 56 40 70z"
            fill="var(--surface)"
            stroke="var(--accent)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M52 26h16M52 36h10"
            stroke="var(--line)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}
