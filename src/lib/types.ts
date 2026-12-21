import type { CSSProperties, ReactNode } from 'react';

/** A special/noted date shown on the calendar. */
export interface CalendarMark<TData = unknown> {
  /** Stable id. Generated automatically by the built-in editor and `useLocalStorageMarks`. */
  id: string;
  /** The day this mark belongs to: a Date or a `YYYY-MM-DD` string. */
  date: Date | string;
  /** Short label, shown in the tooltip and editor. */
  title: string;
  /** Optional longer note. */
  description?: string;
  /** Any CSS color, used for the dot / badge / bar. Falls back to the accent color. */
  color?: string;
  /** Free-form category, e.g. "holiday", "birthday", "meeting". */
  type?: string;
  /** Arbitrary payload for your own use. */
  data?: TData;
}

/** A mark as entered in the editor, before it gets an id. */
export type CalendarMarkInput<TData = unknown> = Omit<CalendarMark<TData>, 'id'> & { id?: string };

export interface DateRange {
  start: Date;
  end: Date;
}

export type CalendarTheme = 'default' | 'minimal' | 'pill' | 'card';
export type CalendarSize = 'sm' | 'md' | 'lg';
export type MarkDisplay = 'dots' | 'badge' | 'bar' | 'none';
export type ScrollStep = 'day' | 'week' | 'page' | number;

/** Everything a day cell knows about itself; passed to `renderDay`. */
export interface DayState {
  date: Date;
  key: string;
  isToday: boolean;
  isSelected: boolean;
  isFocused: boolean;
  isDisabled: boolean;
  isWeekend: boolean;
  isFirstOfMonth: boolean;
  isPast: boolean;
  marks: CalendarMark[];
  isLoadingMarks: boolean;
  /** Localized labels, already formatted. */
  labels: { weekday: string; day: string; month: string };
}

export interface HeaderRenderProps {
  /** Month label of the day at the center of the visible strip (e.g. "December 2026"). */
  monthLabel: string;
  visibleRange: DateRange;
  scrollPrev: () => void;
  scrollNext: () => void;
  goToToday: () => void;
  canScrollPrev: boolean;
  canScrollNext: boolean;
}

/** Override the class of any part. Classes are merged with tailwind-merge, so yours win. */
export interface CalendarClassNames {
  root: string;
  header: string;
  monthLabel: string;
  headerActions: string;
  todayButton: string;
  body: string;
  arrow: string;
  arrowPrev: string;
  arrowNext: string;
  viewport: string;
  day: string;
  dayInner: string;
  dayToday: string;
  daySelected: string;
  dayDisabled: string;
  dayWeekend: string;
  dayPast: string;
  dayFocused: string;
  dayHasMarks: string;
  weekday: string;
  dayNumber: string;
  monthTag: string;
  marks: string;
  markDot: string;
  markBadge: string;
  markBar: string;
  markSkeleton: string;
  tooltip: string;
  editor: string;
}

/** Imperative API exposed through `ref`. */
export interface HorizontalCalendarHandle {
  scrollToDate: (date: Date | string, options?: { behavior?: ScrollBehavior; align?: 'start' | 'center' }) => void;
  scrollToToday: (behavior?: ScrollBehavior) => void;
  /** Scroll by N days (negative = into the past). */
  scrollByDays: (days: number, behavior?: ScrollBehavior) => void;
  scrollPrev: () => void;
  scrollNext: () => void;
  /** Open the built-in mark editor for a date (requires `editable`). */
  openEditor: (date: Date | string) => void;
  closeEditor: () => void;
  /** Clears the async mark cache and re-requests the visible range from `loadMarks`. */
  reloadMarks: () => void;
  getVisibleRange: () => DateRange;
}

export interface HorizontalCalendarProps {
  /* ---------------- Selection ---------------- */
  /** Controlled selected date. Pass `null` for no selection. */
  selectedDate?: Date | string | null;
  /** Initial selected date when uncontrolled. Defaults to today. */
  defaultSelectedDate?: Date | string | null;
  onDateChange?: (date: Date) => void;
  /** Called when any day is clicked, even disabled ones (with `isDisabled` set). */
  onDayClick?: (date: Date, state: DayState) => void;

  /* ---------------- Range & rules ---------------- */
  /** Earliest scrollable date. Default: 10 years before today. */
  minDate?: Date | string;
  /** Latest scrollable date. Default: 10 years after today. */
  maxDate?: Date | string;
  /** Dates that cannot be selected: a list or a predicate. */
  disabledDates?: Array<Date | string> | ((date: Date) => boolean);
  /** Weekdays that cannot be selected (0 = Sunday … 6 = Saturday). */
  disabledWeekdays?: number[];
  /** Disable all days before today. */
  disablePast?: boolean;
  /** Disable all days after today. */
  disableFuture?: boolean;
  /** 0 = Sunday … 6 = Saturday. Used when scrolling by week. Default 0. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** Date to center on first render. Default: selected date, else today. */
  initialScrollDate?: Date | string;
  /** Override "today" (handy for tests and demos). */
  today?: Date | string;

  /* ---------------- Marks ---------------- */
  /** Static special dates. */
  marks?: CalendarMark[];
  /**
   * Async loader. Called per month as months scroll into view (cached).
   * Results are merged with `marks`.
   */
  loadMarks?: (range: DateRange, signal: AbortSignal) => Promise<CalendarMark[]>;
  onMarksLoadError?: (error: unknown, range: DateRange) => void;
  /** How marks are drawn under the day number. Default `dots`. */
  markDisplay?: MarkDisplay;
  /** Max dots before collapsing into "+N". Default 3. */
  maxVisibleMarks?: number;
  /** Show a tooltip listing marks on hover/focus. Default true. */
  showMarkTooltip?: boolean;

  /* ---------------- Editing ---------------- */
  /** Enable the built-in editor (double-click, right-click, long-press, or `E` key). */
  editable?: boolean;
  onMarkAdd?: (mark: CalendarMark) => void;
  onMarkUpdate?: (mark: CalendarMark) => void;
  onMarkDelete?: (mark: CalendarMark) => void;
  /** Color choices in the editor. */
  markColors?: string[];

  /* ---------------- Layout ---------------- */
  /** Fixed day cell width in px. Ignored when `visibleDays` is set. */
  dayWidth?: number;
  /** Fit exactly this many days in the viewport (cell width is computed). */
  visibleDays?: number;
  /** Gap between cells in px. Default 6. */
  gap?: number;
  size?: CalendarSize;
  theme?: CalendarTheme;
  /**
   * Color scheme. Default: inherit (dark when an ancestor has the `dark` class).
   * `dark` forces dark, `light` forces light, `auto` follows the OS setting.
   */
  colorScheme?: 'light' | 'dark' | 'auto';
  /** Accent color (any CSS color). Also settable via the `--hc-accent` CSS variable. */
  accentColor?: string;
  /** Text color on the accent (selected day). Also `--hc-accent-foreground`. */
  accentForeground?: string;

  /* ---------------- Chrome ---------------- */
  showHeader?: boolean;
  showArrows?: boolean;
  showTodayButton?: boolean;
  /** Show the short month name on the 1st of each month. Default true. */
  showMonthOnFirstDay?: boolean;
  /** Show the month name in every cell. */
  showMonthInEveryDay?: boolean;
  /** Format of the weekday label. Default `short` (Mon). */
  weekdayFormat?: 'narrow' | 'short' | 'long';
  /** BCP 47 locale, e.g. "en-US", "fr", "ar". Default: browser locale. */
  locale?: string;
  todayLabel?: string;
  /** How far arrows scroll. Default `week`. */
  scrollStep?: ScrollStep;

  /* ---------------- Behavior ---------------- */
  /** Map vertical mouse-wheel to horizontal scroll. Default true. */
  wheelScroll?: boolean;
  /** Click-and-drag scrolling with the mouse. Default true. */
  dragScroll?: boolean;
  /** Fade the strip edges when more days can be scrolled. Default true. */
  fadeEdges?: boolean;
  /** Snap cells into place after scrolling. Default false. */
  snap?: boolean;
  /** Scroll the selected day to center when it changes. Default true. */
  centerOnSelect?: boolean;
  /** Days rendered beyond each edge of the viewport. Default 10. */
  overscan?: number;
  onVisibleRangeChange?: (range: DateRange) => void;

  /* ---------------- Rendering ---------------- */
  renderDay?: (state: DayState) => ReactNode;
  renderMarks?: (marks: CalendarMark[], state: DayState) => ReactNode;
  renderHeader?: (props: HeaderRenderProps) => ReactNode;
  renderTooltip?: (marks: CalendarMark[], date: Date) => ReactNode;
  prevIcon?: ReactNode;
  nextIcon?: ReactNode;

  className?: string;
  style?: CSSProperties;
  classNames?: Partial<CalendarClassNames>;
  /** Accessible name for the date strip. */
  ariaLabel?: string;
  id?: string;
}
