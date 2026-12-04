import type { ReactNode } from "react";

// Íconos de línea propios (SVG), sin librerías. Son decorativos: el texto de al lado dice qué son.
const paths = {
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  inbox: <><path d="M4 13l2.2-7.2A2 2 0 018.1 4.4h7.8a2 2 0 011.9 1.4L20 13v5a2 2 0 01-2 2H6a2 2 0 01-2-2z" /><path d="M4 13h4.5l1.5 2.5h4l1.5-2.5H20" /></>,
  chat: <><path d="M21 11.5a8.5 8.5 0 01-12.6 7.4L3 20.5l1.6-5.3A8.5 8.5 0 1121 11.5z" /><path d="M8.5 11.5l2.4 2.4 4.6-4.6" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
  panel: <><rect x="3" y="3" width="8" height="10" rx="2" /><rect x="13" y="3" width="8" height="6" rx="2" /><rect x="13" y="12" width="8" height="9" rx="2" /><rect x="3" y="16" width="8" height="5" rx="2" /></>,
  shield: <><path d="M12 3l8 3v5.5c0 4.7-3.3 8.1-8 9.5-4.7-1.4-8-4.8-8-9.5V6z" /><path d="M8.5 12l2.5 2.5 4.5-4.5" /></>,
  phone: <><rect x="6.5" y="2.5" width="11" height="19" rx="3" /><path d="M10.5 18h3" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.8-3.8" /></>,
  grid: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></>,
  sparkles: <><path d="M10 4l1.8 5.2L17 11l-5.2 1.8L10 18l-1.8-5.2L3 11l5.2-1.8z" /><path d="M18 3v4M16 5h4M18.5 16v4M16.5 18h4" /></>,
  polish: <><path d="M10 3h4v7h-4z" /><path d="M8.5 10h7l1.5 3v6a2 2 0 01-2 2H9a2 2 0 01-2-2v-6z" /></>,
  leaf: <><path d="M5 19C4 10 10 4 20 4c0 10-6 16-15 15z" /><path d="M5 19l8-8" /></>,
  feather: <><path d="M20 4c-7-1-13 4-13 11v2h4c6 0 9-6 9-13z" /><path d="M4 20l11-11M8 16h6" /></>,
  pin: <><path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>,
  users: <><circle cx="9" cy="8.5" r="3.5" /><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" /><path d="M16 5.3a3.4 3.4 0 010 6.4M18 14.8c1.9.6 3.1 2.2 3.5 5.2" /></>,
  home: <><path d="M4 11l8-7 8 7" /><path d="M6 10v10h12V10" /></>,
  camera: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17 7h.01" /></>,
  drop: <><path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 01-13 0C5.5 10 12 3 12 3z" /><path d="M9 15a3 3 0 003 3" /></>,
  eye: <><path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" /><circle cx="12" cy="12" r="2.8" /></>,
  scissors: <><circle cx="6" cy="6.5" r="2.5" /><circle cx="6" cy="17.5" r="2.5" /><path d="M8 8l12 10M8 16L20 6" /></>,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof paths;

export default function Icon({ name, className = "h-6 w-6" }: { name: IconName; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {paths[name]}
    </svg>
  );
}
