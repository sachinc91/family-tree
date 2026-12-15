import type { ReactNode } from "react";

// Decorative icons only: always hidden from screen readers, because the button or field next
// to each one already has a text name.
function Icon({ children, size = 20 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      {children}
    </svg>
  );
}

export const IconSearch = () => (
  <Icon>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Icon>
);
export const IconUserPlus = () => (
  <Icon>
    <circle cx="9" cy="8" r="4" />
    <path d="M2 21c0-4 3-6 7-6s7 2 7 6M19 8v6M16 11h6" />
  </Icon>
);
export const IconSignOut = () => (
  <Icon>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
  </Icon>
);
export const IconPlus = ({ size }: { size?: number }) => (
  <Icon size={size}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);
export const IconMinus = ({ size }: { size?: number }) => (
  <Icon size={size}>
    <path d="M5 12h14" />
  </Icon>
);
export const IconEye = ({ size }: { size?: number }) => (
  <Icon size={size}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
  </Icon>
);
export const IconArrowLeft = () => (
  <Icon>
    <path d="M19 12H5M12 19l-7-7 7-7" />
  </Icon>
);
export const IconX = ({ size }: { size?: number }) => (
  <Icon size={size}>
    <path d="M18 6 6 18M6 6l12 12" />
  </Icon>
);

/** The site's mark: a small tree. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 32 32" className="shrink-0">
      <rect width="32" height="32" rx="8" className="fill-brand" />
      <g className="stroke-on-brand" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 25V15M16 15 9 10M16 15l7-5M16 20l-5-3M16 20l5-3" />
      </g>
      <g className="fill-on-brand">
        <circle cx="9" cy="9" r="2.4" />
        <circle cx="23" cy="9" r="2.4" />
        <circle cx="16" cy="6.5" r="2.4" />
      </g>
    </svg>
  );
}
export const IconRelation = ({ size }: { size?: number }) => (
  <Icon size={size}>
    <circle cx="6" cy="7" r="3" />
    <circle cx="18" cy="17" r="3" />
    <path d="M8.5 9 15.5 15" />
  </Icon>
);
export const IconSwap = ({ size }: { size?: number }) => (
  <Icon size={size}>
    <path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />
  </Icon>
);
export const IconTarget = ({ size }: { size?: number }) => (
  <Icon size={size}>
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2v2M12 20v2M2 12h2M20 12h2" />
  </Icon>
);
export const IconMenu = ({ size }: { size?: number }) => (
  <Icon size={size}>
    <path d="M4 6h16M4 12h16M4 18h16" />
  </Icon>
);
/** The phone's one-person-at-a-time tree (8.5). */
export const IconFocus = ({ size }: { size?: number }) => (
  <Icon size={size}>
    <rect x="8" y="2" width="8" height="5" rx="1.5" />
    <rect x="5" y="10" width="14" height="5" rx="1.5" />
    <rect x="8" y="18" width="8" height="4" rx="1.5" />
    <path d="M12 7v3M12 15v3" />
  </Icon>
);
/** The whole canvas, as on a desktop. */
export const IconTree = ({ size }: { size?: number }) => (
  <Icon size={size}>
    <rect x="9" y="2" width="6" height="5" rx="1" />
    <rect x="2" y="17" width="6" height="5" rx="1" />
    <rect x="16" y="17" width="6" height="5" rx="1" />
    <path d="M12 7v5M5 17v-5h14v5" />
  </Icon>
);
