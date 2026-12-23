const PATHS = {
  search: <><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5.5 5.5" /></>,
  close: <path d="M5 5l14 14M19 5 5 19" />,
  copy: <><rect x="8.5" y="8.5" width="11.5" height="11.5" /><path d="M15.500 8.500V4H4v11.500h4.500" /></>,
  check: <path d="m4 12.500 5.500 5.500L20 6.500" />,
  star: <path d="m12 3.500 2.700 5.700 6.300.800-4.600 4.300 1.200 6.200L12 17.500l-5.600 3 1.200-6.200L3 10l6.300-.800z" />,
  plus: <path d="M12 4.500v15M4.500 12h15" />,
  minus: <path d="M4.500 12h15" />,
  play: <path d="M7 4.500v15l12.500-7.500z" fill="currentColor" />,
  swap: <path d="M7 4v15m0 0-3.500-3.500M7 19l3.500-3.500M17 20V5m0 0-3.500 3.500M17 5l3.500 3.500" />,
  tilt: <path d="m12 4 8.500 4.500L12 13 3.500 8.500zM3.500 13.500 12 18l8.500-4.500" />,
  flat: <path d="M4.500 4.500h15v15h-15zM4.500 12h15M12 4.500v15" />,
  edit: <path d="M4 20h4L19.500 8.500l-4-4L4 16zM13 7l4 4" />,
  trash: <path d="M4.500 6.500h15M9 6.500V4h6v2.500M6.500 6.500 7.500 20h9l1-13.500" />,
  download: <path d="M12 4v11m0 0-4.500-4.500M12 15l4.500-4.500M4.500 19.500h15" />,
  upload: <path d="M12 16V5m0 0L7.500 9.500M12 5l4.500 4.500M4.500 19.500h15" />,
  crosshair: <><circle cx="12" cy="12" r="7" /><path d="M12 2v6M12 16v6M2 12h6M16 12h6" /></>,
  pin: <><path d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11z" /><circle cx="12" cy="10" r="2.200" /></>,
  sliders: <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5" />,
  shelf: <path d="M4.500 4h4v16h-4zM11 4h4v16h-4zM17.500 5l3 .800-3 14.700" />,
  share: <path d="M8 11.500 16 7M8 12.500 16 17M5.500 9.500a2.500 2.500 0 1 0 .01 0M18.500 3.500a2.500 2.500 0 1 0 .01 0M18.500 15.500a2.500 2.500 0 1 0 .01 0" />,
  board: <path d="M4 5h16v14H4zM8 15c1-4 4-6 8-6m0 0-2.500-2M16 9l-2 2.500" />,
  run: <path d="M4 18 10 12l3 3 7-9m0 0h-5m5 0v5" />,
  external: <path d="M9 5H5v14h14v-4M13 4.500h6.500V11M19 5l-8 8" />,
};

export default function Icon({ name, size = 20, filled = false }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}
