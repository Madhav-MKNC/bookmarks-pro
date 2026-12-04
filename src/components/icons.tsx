import type { ReactNode } from 'react'

const paths = {
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.6-3.6" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  star: (
    <path d="m12 3 2.72 5.62 6.03.88-4.38 4.34 1.04 6.16L12 17.1 6.59 20l1.04-6.16L3.25 9.5l6.03-.88Z" />
  ),
  grid: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </>
  ),
  list: (
    <>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <path d="M4 6h.01M4 12h.01M4 18h.01" />
    </>
  ),
  folder: (
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
  ),
  chevron: <path d="m9 6 6 6-6 6" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  edit: (
    <>
      <path d="M4 20h4L20 8l-4-4L4 16Z" />
      <path d="m14 6 4 4" />
    </>
  ),
  trash: <path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13" />,
  bookmark: <path d="M6 3h12v18l-6-4-6 4Z" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5Z" />
      <path d="m3 13 9 5 9-5" />
    </>
  ),
  tag: (
    <>
      <path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9Z" />
      <circle cx="7.5" cy="7.5" r="1.2" />
    </>
  ),
  hashtag: (
    <>
      <path d="M10 3 8 21M16 3l-2 18M4 9h17M3 15h17" />
    </>
  ),
  palette: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="8.5" cy="10" r="0.9" />
      <circle cx="12" cy="7.8" r="0.9" />
      <circle cx="15.5" cy="10" r="0.9" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.2 2" />
    </>
  ),
  copy: (
    <>
      <rect x="8" y="8" width="11" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2" />
    </>
  ),
  check: <path d="m5 12 5 5 9-10" />,
  sparkles: (
    <>
      <path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z" />
      <path d="m18 15.5.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z" />
    </>
  ),
  dense: (
    <>
      <rect x="3" y="4" width="4" height="3" rx="1" />
      <rect x="3" y="10.5" width="4" height="3" rx="1" />
      <rect x="3" y="17" width="4" height="3" rx="1" />
      <path d="M10 5.5h11M10 12h11M10 18.5h11" />
    </>
  ),
  columns: (
    <>
      <rect x="3" y="5" width="5" height="14" rx="1.5" />
      <rect x="9.5" y="5" width="5" height="14" rx="1.5" />
      <rect x="16" y="5" width="5" height="14" rx="1.5" />
    </>
  ),
  github: (
    <path d="M9 20c-4 1.3-4-2.2-5.5-3M15 21v-3.4c0-1 .1-1.4-.5-2 2.8-.3 5.7-1.4 5.7-6.2a4.9 4.9 0 0 0-1.3-3.4 4.5 4.5 0 0 0-.1-3.4s-1.1-.3-3.6 1.4a12.3 12.3 0 0 0-6.4 0C6.3 2.3 5.2 2.6 5.2 2.6a4.5 4.5 0 0 0-.1 3.4A4.9 4.9 0 0 0 3.8 9.4c0 4.8 2.9 5.9 5.7 6.2-.5.5-.6 1.1-.5 2V21" />
  ),
  refresh: (
    <>
      <path d="M20 11a8 8 0 1 0-2.3 6.7" />
      <path d="M20 4v7h-7" />
    </>
  ),
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof paths

export function Icon({
  name,
  size = 16,
  className,
}: {
  name: IconName
  size?: number
  className?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}
