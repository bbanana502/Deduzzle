/**
 * Deduzzle 아이콘 세트: 기본 이모티콘 대신 쓰는 선 그림 아이콘 (24×24, 2px 둥근 선).
 * 글자색(currentColor)을 따라가므로 text-* 로 색을 정한다.
 */

const PATHS = {
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      <path d="M12 15v2" />
    </>
  ),
  game: (
    <>
      <path d="M7 8h10a4.5 4.5 0 0 1 4.5 4.5v1A3 3 0 0 1 16.3 16L15 14.5H9L7.7 16a3 3 0 0 1-5.2-2.5v-1A4.5 4.5 0 0 1 7 8Z" />
      <path d="M7.5 10.5v3M6 12h3" />
      <path d="M15.5 11h.01M17.5 13h.01" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8h3l1.8-2.5h6.4L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  edit: (
    <>
      <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16Z" />
      <path d="M13.5 6.5l4 4" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  bell: (
    <>
      <path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15Z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </>
  ),
  hourglass: <path d="M7 3h10M7 21h10M8 3v3.5l4 5.5 4-5.5V3M8 21v-3.5l4-5.5 4 5.5V21" />,
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
      <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2A6.5 6.5 0 0 1 21.5 20" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0Z" />
      <path d="M8 6H5.5a2.5 2.5 0 0 0 2.6 4M16 6h2.5a2.5 2.5 0 0 1-2.6 4" />
      <path d="M12 13v3.5M9 20.5h6M10 16.5h4v4h-4Z" />
    </>
  ),
  chat: (
    <>
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
      <path d="M9 10.5h6M9 14h3.5" />
    </>
  ),
  flame: <path d="M12 3c.8 3 5 5 5 10a5 5 0 0 1-10 0c0-2 .9-3.6 2.2-4.7.2 1.6 1 2.7 2.1 2.9-.8-2.9.1-5.8.7-8.2Z" />,
  puzzle: <path d="M9.5 4h3v1.5a1.75 1.75 0 0 0 3.5 0V4H20v5.5h-1.5a1.75 1.75 0 0 0 0 3.5H20V20h-5.5v-1.5a1.75 1.75 0 0 0-3.5 0V20H4v-5.5h1.5a1.75 1.75 0 0 0 0-3.5H4V4Z" />,
  star: <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9Z" />,
  bolt: <path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12Z" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.2" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="16" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  sprout: (
    <>
      <path d="M12 21v-8" />
      <path d="M12 13c0-4-3-6.5-7.5-6.5 0 4.2 3 6.5 7.5 6.5Z" />
      <path d="M12 11c0-3.3 2.5-5.5 6.5-5.5 0 3.6-2.6 5.5-6.5 5.5Z" />
    </>
  ),
  layers: (
    <>
      <path d="M12 3 3 8l9 5 9-5Z" />
      <path d="M3 12.5l9 5 9-5M3 17l9 5 9-5" />
    </>
  ),
  medal: (
    <>
      <path d="M8 3l3.2 7M16 3l-3.2 7" />
      <circle cx="12" cy="15" r="5.5" />
      <path d="M12 12.5l.9 1.8 2 .3-1.45 1.4.35 2L12 17.1l-1.8.9.35-2L9.1 14.6l2-.3Z" />
    </>
  ),
  bulb: (
    <>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.5 10.9c.4.3.5.7.5 1.1v1h6v-1c0-.4.2-.8.5-1.1A6 6 0 0 0 12 3Z" />
    </>
  ),
  mountain: (
    <>
      <path d="M2.5 20 9.5 7.5l4.5 7.5 2-3 5.5 8Z" />
      <path d="M7.7 10.8l1.8 1.2 1.6-1.6" />
    </>
  ),
  gem: (
    <>
      <path d="M6.5 4h11l3.5 5-9 11L3 9Z" />
      <path d="M3 9h18M9.5 4 12 20l2.5-16" />
    </>
  ),
  dice: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3.5" />
      <path d="M8.5 8.5h.01M15.5 15.5h.01M12 12h.01M15.5 8.5h.01M8.5 15.5h.01" strokeWidth={2.6} />
    </>
  ),
  question: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.25c-.7.33-1.1.9-1.1 1.6V14" />
      <path d="M12 17h.01" strokeWidth={2.6} />
    </>
  ),
  sparkle: <path d="M12 3c.6 4.5 2.5 6.4 7 7-4.5.6-6.4 2.5-7 7-.6-4.5-2.5-6.4-7-7 4.5-.6 6.4-2.5 7-7ZM19 15c.25 1.8 1 2.6 2.8 2.8-1.8.25-2.55 1-2.8 2.8-.25-1.8-1-2.55-2.8-2.8 1.8-.2 2.55-1 2.8-2.8Z" />,
  chart: (
    <>
      <path d="M4 20V4M4 20h16" />
      <path d="M8 16v-4M12 16V8M16 16v-6" />
    </>
  ),
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  external: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  circle: <circle cx="12" cy="12" r="8" />,
  calculator: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="3" />
      <path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" />
    </>
  ),
  palette: (
    <>
      <circle cx="6.5" cy="12" r="2.5" />
      <circle cx="12" cy="12" r="2.5" />
      <circle cx="17.5" cy="12" r="2.5" />
      <path d="M3 17.5h18" />
    </>
  ),
  table: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <path d="M3.5 9.5h17M3.5 14.5h17M9.5 4.5v15M15 4.5v15" />
    </>
  ),
  letter: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
      <path d="M8 9h4.5M10.2 9c0 2.6-1 4.6-3 6M10.5 12.5l2.5 2.5M15.5 8.5v7.5M15.5 12h2" />
    </>
  ),
  /** 새로 만들기·올리기: 둥근 네모 안의 + */
  addBox: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4.5" />
      <path d="M12 8.5v7M8.5 12h7" />
    </>
  ),
  flag: <path d="M5 21V4M5 4h11l-2 4 2 4H5" />,
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "h-5 w-5", strokeWidth = 2, label }: { name: IconName; className?: string; strokeWidth?: number; label?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {PATHS[name]}
    </svg>
  );
}
