const PATHS = {
  today: <path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5" />,
  stats: <path d="M5 20v-8M12 20V4M19 20v-11" strokeWidth="3.5" />,
  settings: <path d="M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500v5M8 14.500v5" />,
  logout: <path d="M10 4H4v16h6M9 12h11M16 7l5 5-5 5" />,
  play: <path d="M7 4.500v15l12-7.500z" fill="currentColor" />,
  pause: <path d="M8 5v14M16 5v14" strokeWidth="4" />,
  reset: <path d="M4 12a8 8 0 1 0 2.500-5.800M4 4v5h5" />,
  skip: <path d="M5 5l10 7-10 7zM19 5v14" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  up: <path d="M12 20V5M5 11l7-7 7 7" />,
  later: <path d="M5 12h13M12 6l6 6-6 6M21 5v14" />,
  edit: <path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" />,
  repeat: <path d="M17 3l3 3-3 3M20 6H8a4 4 0 0 0-4 4v1M7 21l-3-3 3-3M4 18h12a4 4 0 0 0 4-4v-1" />,
  steps: <path d="M4 6l2 2 3-4M4 16l2 2 3-4M13 7h7M13 17h7" />,
  sound: <path d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6M19.500 6.500a8 8 0 0 1 0 11" />,
  expand: <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />,
  plus: <path d="M12 5v14M5 12h14" strokeWidth="3" />,
}

export default function Icon({ name, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  )
}
