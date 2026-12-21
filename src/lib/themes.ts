import type { CalendarClassNames, CalendarSize, CalendarTheme } from './types';

/**
 * Accent colors come from CSS variables set on the root element:
 *   --hc-a       accent           (prop `accentColor` or your `--hc-accent`)
 *   --hc-a-fg    text on accent   (prop `accentForeground` or your `--hc-accent-foreground`)
 *   --hc-a-soft  14% tint of the accent
 *   --hc-a-text  accent used as text on the page background (lighter in dark mode for contrast)
 *
 * NOTE: class strings must stay complete literals so Tailwind can detect them.
 */

/** Internal extras used by themes for per-state styling of the number. */
export interface ThemeClasses extends CalendarClassNames {
  dayNumberSelected: string;
  dayNumberToday: string;
  weekdaySelected: string;
}

const base: ThemeClasses = {
  root:
    'relative flex w-full min-w-0 flex-col gap-2 font-sans text-zinc-800 [--hc-a-text:var(--hc-a)] dark:text-zinc-100 dark:[--hc-a-text:color-mix(in_oklab,var(--hc-a)_55%,white)]',
  header: 'flex items-center justify-between gap-2 px-1',
  monthLabel: 'm-0 text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50',
  headerActions: 'flex items-center gap-1',
  todayButton:
    'cursor-pointer rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-700 shadow-sm transition-colors hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--hc-a) dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800',
  body: 'relative flex items-center gap-1.5',
  arrow:
    'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white p-0 text-zinc-600 shadow-sm transition-colors hover:bg-zinc-50 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--hc-a) disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800',
  arrowPrev: '',
  arrowNext: '',
  viewport:
    'relative min-w-0 flex-1 overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-xl outline-none [contain:inline-size] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
  day: 'absolute top-0 h-full cursor-pointer outline-none',
  dayInner:
    'relative flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-xl select-none transition-[background-color,color,box-shadow,transform] duration-150 hover:bg-zinc-100 dark:hover:bg-zinc-800/70',
  dayToday: 'bg-(--hc-a-soft) text-(--hc-a-text) hover:bg-(--hc-a-soft)',
  daySelected:
    'bg-(--hc-a) text-(--hc-a-fg) shadow-md hover:bg-(--hc-a) dark:hover:bg-(--hc-a)',
  dayDisabled: 'cursor-not-allowed opacity-35 hover:bg-transparent dark:hover:bg-transparent',
  dayWeekend: '',
  dayPast: '',
  dayFocused: 'ring-2 ring-(--hc-a) ring-offset-2 ring-offset-white dark:ring-offset-zinc-950',
  dayHasMarks: '',
  weekday: 'text-[0.68em] font-medium uppercase tracking-wide opacity-70',
  dayNumber: 'text-[1.35em] leading-none font-semibold tabular-nums',
  monthTag: 'text-[0.6em] font-semibold uppercase leading-none tracking-wide opacity-70',
  marks: 'flex h-1.5 items-center justify-center gap-[3px]',
  markDot: 'block size-1.5 shrink-0 rounded-full',
  markBadge:
    'absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] leading-none font-bold text-white shadow ring-2 ring-white dark:ring-zinc-950',
  markBar: 'block h-1 w-full rounded-full',
  markSkeleton: 'block size-1.5 animate-pulse rounded-full bg-zinc-300 dark:bg-zinc-600',
  tooltip:
    'pointer-events-none max-w-64 rounded-lg bg-zinc-900 px-3 py-2 text-xs text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900',
  editor:
    'w-72 rounded-xl border border-zinc-200 bg-white p-3 text-sm text-zinc-800 shadow-xl dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100',
  dayNumberSelected: '',
  dayNumberToday: '',
  weekdaySelected: '',
};

const themes: Record<CalendarTheme, Partial<ThemeClasses>> = {
  default: {},
  minimal: {
    dayInner:
      'relative flex h-full w-full flex-col items-center justify-center gap-1 rounded-lg select-none transition-colors duration-150 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/50',
    dayToday: 'text-(--hc-a-text)',
    daySelected: 'hover:bg-transparent dark:hover:bg-transparent',
    dayNumber:
      'flex size-[1.9em] items-center justify-center rounded-full text-[1.15em] leading-none font-semibold tabular-nums transition-colors',
    dayNumberSelected: 'bg-(--hc-a) text-(--hc-a-fg) shadow',
    dayNumberToday: 'ring-1 ring-(--hc-a)',
    weekdaySelected: 'text-(--hc-a-text) opacity-100',
  },
  pill: {
    dayInner:
      'relative flex h-full w-full flex-col items-center justify-center gap-1 rounded-full border border-zinc-200 bg-white select-none transition-[background-color,color,border-color,box-shadow] duration-150 hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800',
    dayToday: 'border-(--hc-a) text-(--hc-a-text) hover:border-(--hc-a)',
    daySelected:
      'border-(--hc-a) bg-(--hc-a) text-(--hc-a-fg) shadow-lg hover:border-(--hc-a) hover:bg-(--hc-a) dark:border-(--hc-a) dark:bg-(--hc-a) dark:hover:bg-(--hc-a)',
  },
  card: {
    dayInner:
      'relative flex h-full w-full flex-col items-center justify-center gap-1 rounded-2xl border border-zinc-200 bg-white shadow-sm select-none transition-[background-color,color,border-color,box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900',
    dayToday: 'border-(--hc-a) text-(--hc-a-text)',
    daySelected:
      'border-(--hc-a) bg-(--hc-a-soft) text-(--hc-a-text) shadow-md ring-1 ring-(--hc-a) dark:border-(--hc-a) dark:bg-(--hc-a-soft)',
    dayWeekend: 'bg-zinc-50 dark:bg-zinc-900/60',
  },
};

export const sizeConfig: Record<CalendarSize, { width: number; heightClass: string; fontClass: string }> = {
  sm: { width: 48, heightClass: 'h-16', fontClass: 'text-xs' },
  md: { width: 60, heightClass: 'h-20', fontClass: 'text-sm' },
  lg: { width: 76, heightClass: 'h-24', fontClass: 'text-base' },
};

export function getThemeClasses(theme: CalendarTheme): ThemeClasses {
  return { ...base, ...themes[theme] };
}

export const DEFAULT_MARK_COLORS = [
  '#4f46e5',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#ec4899',
  '#8b5cf6',
  '#64748b',
];
