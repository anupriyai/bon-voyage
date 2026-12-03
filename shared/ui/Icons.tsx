import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 18, children, ...rest }: P) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const Check = (p: P) => (
  <Svg strokeWidth={2.6} {...p}>
    <path d="M20 6 9 17l-5-5" />
  </Svg>
);
export const Arrow = (p: P) => (
  <Svg {...p}>
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </Svg>
);
export const Sparkle = (p: P) => (
  <Svg {...p}>
    <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
  </Svg>
);
export const GlobeIcon = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18" />
    <path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18z" />
  </Svg>
);
export const Chevron = (p: P) => (
  <Svg strokeWidth={2.2} {...p}>
    <path d="m6 9 6 6 6-6" />
  </Svg>
);
export const ChevronUp = (p: P) => (
  <Svg strokeWidth={2.6} {...p}>
    <path d="m6 15 6-6 6 6" />
  </Svg>
);
export const Mic = (p: P) => (
  <Svg {...p}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0" />
    <path d="M12 18v3" />
  </Svg>
);
export const Lock = (p: P) => (
  <Svg {...p}>
    <rect x="4" y="10" width="16" height="11" rx="2" />
    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
  </Svg>
);
export const Close = (p: P) => (
  <Svg strokeWidth={2.2} {...p}>
    <path d="M6 6l12 12" />
    <path d="M18 6 6 18" />
  </Svg>
);
export const Plane = (p: P) => (
  <Svg strokeWidth={1.75} {...p}>
    <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
  </Svg>
);
export const Car = (p: P) => (
  <Svg strokeWidth={1.75} {...p}>
    <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
    <circle cx="7" cy="17" r="2" />
    <path d="M9 17h6" />
    <circle cx="17" cy="17" r="2" />
  </Svg>
);
export const Bed = (p: P) => (
  <Svg strokeWidth={1.75} {...p}>
    <path d="M2 4v16" />
    <path d="M2 8h18a2 2 0 0 1 2 2v10" />
    <path d="M2 17h20" />
    <path d="M6 8v9" />
  </Svg>
);
export const Care = (p: P) => (
  <Svg strokeWidth={1.75} {...p}>
    <path d="M11 2v2" />
    <path d="M5 2v2" />
    <path d="M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1" />
    <path d="M8 15a6 6 0 0 0 12 0v-3" />
    <circle cx="20" cy="10" r="2" />
  </Svg>
);
export const Upload = (p: P) => (
  <Svg strokeWidth={1.8} {...p}>
    <path d="M12 16V4" />
    <path d="m6 10 6-6 6 6" />
    <path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
  </Svg>
);
export const Person = (p: P) => (
  <Svg strokeWidth={1.9} {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </Svg>
);
export const Plus = (p: P) => (
  <Svg strokeWidth={2.2} {...p}>
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </Svg>
);
export const Menu = (p: P) => (
  <Svg {...p}>
    <path d="M4 7h16" />
    <path d="M4 12h16" />
    <path d="M4 17h16" />
  </Svg>
);
export const PlayIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M7 4.5v15l12-7.5z" />
  </svg>
);
export const PauseIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="6" y="5" width="4" height="14" rx="1" />
    <rect x="14" y="5" width="4" height="14" rx="1" />
  </svg>
);

/** A leaf pointing up from (0,0): length l, half-width w. */
const leaf = (l: number, w: number) => `M0 0C${w * 0.9} ${-l * 0.25} ${w * 0.75} ${-l * 0.8} 0 ${-l}C${-w * 0.75} ${-l * 0.8} ${-w * 0.9} ${-l * 0.25} 0 0Z`;

/** The Bon Voyage butterfly: four petals (sand, burgundy, light and steel blue) with a plane climbing the burgundy one. */
export function Logo({ size = 32 }: { size?: number; light?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <path d={leaf(40, 14)} transform="translate(45 52) rotate(-62)" fill="#EAD3AC" />
      <path d={leaf(40, 14)} transform="translate(45 57) rotate(-145)" fill="#B3C6DE" />
      <path d={leaf(42, 15)} transform="translate(50 57) rotate(140)" fill="#8299B2" />
      <g transform="translate(48 56) rotate(38)">
        <path d={leaf(58, 19)} fill="#6B2034" />
        <path d="M-1 -3C-4 -18 -1 -31 3 -41" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
        <path transform="translate(5 -46) rotate(14) scale(.95)" fill="#fff" d="M0 -6C.9 -6 1.2 -4.8 1.2 -3.6V-1.2L7 2.2V3.6L1.2 1.8V4.8L3 6.2V7.2L0 6.4L-3 7.2V6.2L-1.2 4.8V1.8L-7 3.6V2.2L-1.2 -1.2V-3.6C-1.2 -4.8 -.9 -6 0 -6Z" />
      </g>
    </svg>
  );
}
