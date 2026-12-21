import type { SVGProps } from 'react';

const common: SVGProps<SVGSVGElement> = {
  width: 16,
  height: 16,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export const ChevronLeft = () => (
  <svg {...common}>
    <path d="m15 18-6-6 6-6" />
  </svg>
);
export const ChevronRight = () => (
  <svg {...common}>
    <path d="m9 18 6-6-6-6" />
  </svg>
);
export const CloseIcon = () => (
  <svg {...common} width={14} height={14}>
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);
export const PencilIcon = () => (
  <svg {...common} width={14} height={14}>
    <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </svg>
);
export const TrashIcon = () => (
  <svg {...common} width={14} height={14}>
    <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
  </svg>
);
