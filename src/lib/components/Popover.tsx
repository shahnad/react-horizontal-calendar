import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '../utils/cn';

interface PopoverProps {
  /** Horizontal center of the anchor, relative to the positioned container. */
  anchorX: number;
  containerWidth: number;
  hidden?: boolean;
  className?: string;
  children: ReactNode;
  role?: string;
  id?: string;
  'aria-label'?: string;
  caretClassName?: string;
}

/** Absolutely positioned bubble under the strip that stays inside the container. */
export function Popover({ anchorX, containerWidth, hidden, className, children, caretClassName, ...aria }: PopoverProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const w = ref.current?.offsetWidth ?? 0;
    if (w !== width) setWidth(w);
  });

  const margin = 4;
  const left = Math.max(margin, Math.min(anchorX - width / 2, containerWidth - width - margin));
  const caretLeft = Math.max(12, Math.min(anchorX - left, width - 12));

  return (
    <div
      ref={ref}
      {...aria}
      className={cn('absolute z-30', hidden && 'invisible', className)}
      style={{ left, top: 'calc(100% + 10px)', opacity: width ? undefined : 0 }}
    >
      <span
        aria-hidden
        className={cn('absolute -top-1 size-2.5 -translate-x-1/2 rotate-45 rounded-[2px] bg-inherit', caretClassName)}
        style={{ left: caretLeft }}
      />
      <div className="relative">{children}</div>
    </div>
  );
}
