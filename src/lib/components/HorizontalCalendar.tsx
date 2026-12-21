import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type {
  CalendarMark,
  CalendarMarkInput,
  DateRange,
  DayState,
  HorizontalCalendarHandle,
  HorizontalCalendarProps,
} from '../types';
import { DEFAULT_MARK_COLORS, getThemeClasses, sizeConfig, type ThemeClasses } from '../themes';
import { useMarks } from '../hooks/useMarks';
import { cn } from '../utils/cn';
import {
  addDays,
  addMonths,
  clampDate,
  differenceInDays,
  formatDate,
  isWeekend as isWeekendDate,
  startOfWeek,
  toDate,
  toDateKey,
} from '../utils/date';
import { generateId } from '../utils/id';
import { DayCell } from './DayCell';
import { MarkEditor } from './MarkEditor';
import { Popover } from './Popover';
import { ChevronLeft, ChevronRight } from './icons';

/** Horizontal breathing room inside the scroller so focus rings/shadows aren't clipped. */
const EDGE_PAD = 4;
const LONG_PRESS_MS = 500;
const DRAG_THRESHOLD = 5;

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

type Align = 'start' | 'center' | 'end';

export const HorizontalCalendar = forwardRef<HorizontalCalendarHandle, HorizontalCalendarProps>(
  function HorizontalCalendar(props, ref) {
    const {
      selectedDate,
      defaultSelectedDate,
      onDateChange,
      onDayClick,
      minDate,
      maxDate,
      disabledDates,
      disabledWeekdays,
      disablePast = false,
      disableFuture = false,
      weekStartsOn = 0,
      initialScrollDate,
      today: todayProp,
      marks,
      loadMarks,
      onMarksLoadError,
      markDisplay = 'dots',
      maxVisibleMarks = 3,
      showMarkTooltip = true,
      editable = false,
      onMarkAdd,
      onMarkUpdate,
      onMarkDelete,
      markColors = DEFAULT_MARK_COLORS,
      dayWidth,
      visibleDays,
      gap = 6,
      size = 'md',
      theme = 'default',
      colorScheme,
      accentColor,
      accentForeground,
      showHeader = true,
      showArrows = true,
      showTodayButton = true,
      showMonthOnFirstDay = true,
      showMonthInEveryDay = false,
      weekdayFormat = 'short',
      locale,
      todayLabel = 'Today',
      scrollStep = 'week',
      wheelScroll = true,
      dragScroll = true,
      snap = false,
      fadeEdges = true,
      centerOnSelect = true,
      overscan = 10,
      onVisibleRangeChange,
      renderDay,
      renderMarks,
      renderHeader,
      renderTooltip,
      prevIcon,
      nextIcon,
      className,
      style,
      classNames,
      ariaLabel = 'Choose a date',
      id: idProp,
    } = props;

    const autoId = useId();
    const baseId = (idProp ?? `hc${autoId}`).replace(/[^a-zA-Z0-9_-]/g, '');

    /* ------------------------------------------------------------ */
    /* Dates & range                                                  */
    /* ------------------------------------------------------------ */
    const [mountToday] = useState(() => new Date());
    const todayKey = toDateKey(todayProp ? toDate(todayProp) : mountToday);
    const today = useMemo(() => toDate(todayKey), [todayKey]);

    const minKey = toDateKey(minDate ? toDate(minDate) : addMonths(today, -120));
    const maxKey = toDateKey(maxDate ? toDate(maxDate) : addMonths(today, 120));
    const min = useMemo(() => toDate(minKey), [minKey]);
    const max = useMemo(() => toDate(maxKey), [maxKey]);
    const totalDays = Math.max(1, differenceInDays(max, min) + 1);

    const indexOf = useCallback((date: Date) => differenceInDays(date, min), [min]);
    const dateAt = useCallback((index: number) => addDays(min, index), [min]);

    /* ------------------------------------------------------------ */
    /* Selection (controlled / uncontrolled)                          */
    /* ------------------------------------------------------------ */
    const isControlled = selectedDate !== undefined;
    const [internalKey, setInternalKey] = useState<string | null>(() => {
      if (defaultSelectedDate === null) return null;
      return toDateKey(defaultSelectedDate ? toDate(defaultSelectedDate) : today);
    });
    const selectedKey = isControlled ? (selectedDate ? toDateKey(toDate(selectedDate)) : null) : internalKey;

    /* ------------------------------------------------------------ */
    /* Disabled rules                                                 */
    /* ------------------------------------------------------------ */
    const disabledSet = useMemo(
      () => (Array.isArray(disabledDates) ? new Set(disabledDates.map((d) => toDateKey(toDate(d)))) : null),
      [disabledDates],
    );
    const isDisabled = useCallback(
      (date: Date, key: string) => {
        if (disablePast && key < todayKey) return true;
        if (disableFuture && key > todayKey) return true;
        if (disabledWeekdays?.includes(date.getDay())) return true;
        if (disabledSet?.has(key)) return true;
        if (typeof disabledDates === 'function' && disabledDates(date)) return true;
        return false;
      },
      [disablePast, disableFuture, todayKey, disabledWeekdays, disabledSet, disabledDates],
    );

    /* ------------------------------------------------------------ */
    /* Measurements                                                   */
    /* ------------------------------------------------------------ */
    const bodyRef = useRef<HTMLDivElement>(null);
    const viewportRef = useRef<HTMLDivElement>(null);
    const [metrics, setMetrics] = useState({ viewportWidth: 0, viewportLeft: 0, bodyWidth: 0 });
    const { viewportWidth, viewportLeft, bodyWidth } = metrics;

    useIsomorphicLayoutEffect(() => {
      const body = bodyRef.current;
      const viewport = viewportRef.current;
      if (!body || !viewport) return;
      const measure = () => {
        const next = {
          viewportWidth: viewport.clientWidth,
          viewportLeft: viewport.offsetLeft,
          bodyWidth: body.clientWidth,
        };
        setMetrics((prev) =>
          prev.viewportWidth === next.viewportWidth &&
          prev.viewportLeft === next.viewportLeft &&
          prev.bodyWidth === next.bodyWidth
            ? prev
            : next,
        );
      };
      measure();
      if (typeof ResizeObserver === 'undefined') return;
      const ro = new ResizeObserver(measure);
      ro.observe(body);
      ro.observe(viewport);
      return () => ro.disconnect();
    }, [showArrows]);

    const sizing = sizeConfig[size];
    const stride = visibleDays
      ? Math.max(1, (viewportWidth - 2 * EDGE_PAD + gap) / visibleDays)
      : (dayWidth ?? sizing.width) + gap;
    const cellWidth = Math.max(1, stride - gap);
    const contentWidth = 2 * EDGE_PAD + totalDays * stride - gap;
    const maxScroll = Math.max(0, contentWidth - viewportWidth);

    /* ------------------------------------------------------------ */
    /* Scroll state                                                   */
    /* ------------------------------------------------------------ */
    const [scrollLeft, setScrollLeft] = useState(0);
    const rafRef = useRef(0);
    /** Center of the viewport in "day" units — used to keep position on resize. */
    const centerPosRef = useRef(0);
    const didInitRef = useRef(false);
    const prevLayoutRef = useRef({ stride, viewportWidth });

    const syncScroll = useCallback(() => {
      const el = viewportRef.current;
      if (!el) return;
      setScrollLeft(el.scrollLeft);
      if (stride > 0) centerPosRef.current = (el.scrollLeft - EDGE_PAD + el.clientWidth / 2) / stride;
    }, [stride]);

    const onScroll = useCallback(() => {
      if (rafRef.current) return;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = 0;
        syncScroll();
      });
    }, [syncScroll]);

    useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

    const leftForIndex = useCallback(
      (index: number, align: Align) => {
        const cellLeft = EDGE_PAD + index * stride;
        let target: number;
        if (align === 'center') target = cellLeft - (viewportWidth - cellWidth) / 2;
        else if (align === 'end') target = cellLeft + cellWidth + EDGE_PAD - viewportWidth;
        else target = cellLeft - EDGE_PAD;
        return Math.max(0, Math.min(target, maxScroll));
      },
      [stride, viewportWidth, cellWidth, maxScroll],
    );

    const scrollToLeft = useCallback((left: number, behavior: ScrollBehavior) => {
      const el = viewportRef.current;
      if (!el) return;
      if (typeof el.scrollTo === 'function') el.scrollTo({ left, behavior });
      else el.scrollLeft = left;
    }, []);

    const scrollToIndex = useCallback(
      (index: number, behavior: ScrollBehavior = 'smooth', align: Align = 'center') => {
        const clamped = Math.max(0, Math.min(totalDays - 1, index));
        scrollToLeft(leftForIndex(clamped, align), behavior);
      },
      [leftForIndex, totalDays, scrollToLeft],
    );

    // Initial positioning, and keeping the same center date when the layout changes.
    useIsomorphicLayoutEffect(() => {
      const el = viewportRef.current;
      if (!el || viewportWidth === 0) return;
      const prev = prevLayoutRef.current;
      if (!didInitRef.current) {
        didInitRef.current = true;
        const initial = initialScrollDate ? toDate(initialScrollDate) : selectedKey ? toDate(selectedKey) : today;
        el.scrollLeft = leftForIndex(indexOf(clampDate(initial, min, max)), 'center');
        syncScroll();
      } else if (prev.stride !== stride || prev.viewportWidth !== viewportWidth) {
        el.scrollLeft = Math.max(0, EDGE_PAD + centerPosRef.current * stride - viewportWidth / 2);
        syncScroll();
      }
      prevLayoutRef.current = { stride, viewportWidth };
    }, [viewportWidth, stride]);

    // Center the selected day whenever the selection changes.
    const prevSelectedRef = useRef(selectedKey);
    useEffect(() => {
      if (prevSelectedRef.current === selectedKey) return;
      prevSelectedRef.current = selectedKey;
      if (centerOnSelect && selectedKey && didInitRef.current) {
        scrollToIndex(indexOf(toDate(selectedKey)), 'smooth');
      }
    }, [selectedKey, centerOnSelect, scrollToIndex, indexOf]);

    /* ------------------------------------------------------------ */
    /* Visible range                                                  */
    /* ------------------------------------------------------------ */
    const firstVisible = Math.min(totalDays - 1, Math.max(0, Math.floor((scrollLeft - EDGE_PAD) / stride)));
    const lastVisible = Math.min(
      totalDays - 1,
      Math.max(firstVisible, Math.floor((scrollLeft - EDGE_PAD + viewportWidth - 1) / stride)),
    );
    const renderStart = Math.max(0, firstVisible - overscan);
    const renderEnd = viewportWidth ? Math.min(totalDays - 1, lastVisible + overscan) : -1;
    const centerIndex = Math.max(
      0,
      Math.min(totalDays - 1, Math.floor((scrollLeft - EDGE_PAD + viewportWidth / 2) / stride)),
    );

    const visibleStartKey = toDateKey(dateAt(firstVisible));
    const visibleEndKey = toDateKey(dateAt(lastVisible));
    const visibleRange = useMemo<DateRange>(
      () => ({ start: toDate(visibleStartKey), end: toDate(visibleEndKey) }),
      [visibleStartKey, visibleEndKey],
    );

    const onRangeRef = useRef(onVisibleRangeChange);
    onRangeRef.current = onVisibleRangeChange;
    useEffect(() => {
      if (viewportWidth) onRangeRef.current?.(visibleRange);
    }, [visibleRange, viewportWidth]);

    const loadStartKey = toDateKey(dateAt(renderStart));
    const loadEndKey = toDateKey(dateAt(Math.max(renderStart, renderEnd)));
    const loadRange = useMemo<DateRange | null>(
      () => (viewportWidth ? { start: toDate(loadStartKey), end: toDate(loadEndKey) } : null),
      [loadStartKey, loadEndKey, viewportWidth],
    );

    const { marksByDay, loadingMonths, reload, cacheUpsert, cacheRemove } = useMarks({
      marks,
      loadMarks,
      onError: onMarksLoadError,
      range: loadRange,
    });

    /* ------------------------------------------------------------ */
    /* Focus (keyboard) & popovers                                    */
    /* ------------------------------------------------------------ */
    const [focusedKey, setFocusedKey] = useState<string>(() => selectedKey ?? todayKey);
    const [keyboardFocus, setKeyboardFocus] = useState(false);
    const [hoverKey, setHoverKey] = useState<string | null>(null);
    const [editorKey, setEditorKey] = useState<string | null>(null);

    const select = useCallback(
      (date: Date) => {
        const key = toDateKey(date);
        if (isDisabled(date, key)) return;
        setFocusedKey(key);
        if (!isControlled) setInternalKey(key);
        onDateChange?.(date);
      },
      [isDisabled, isControlled, onDateChange],
    );

    const ensureVisible = useCallback(
      (index: number) => {
        const cellLeft = EDGE_PAD + index * stride;
        if (cellLeft < scrollLeft + EDGE_PAD) scrollToIndex(index, 'smooth', 'start');
        else if (cellLeft + cellWidth > scrollLeft + viewportWidth - EDGE_PAD) scrollToIndex(index, 'smooth', 'end');
      },
      [stride, scrollLeft, cellWidth, viewportWidth, scrollToIndex],
    );

    const moveFocus = useCallback(
      (date: Date) => {
        const next = clampDate(date, min, max);
        setFocusedKey(toDateKey(next));
        ensureVisible(indexOf(next));
      },
      [min, max, ensureVisible, indexOf],
    );

    const openEditor = useCallback(
      (date: Date) => {
        if (!editable) return;
        const target = clampDate(date, min, max);
        setHoverKey(null);
        setEditorKey(toDateKey(target));
        ensureVisible(indexOf(target));
      },
      [editable, min, max, ensureVisible, indexOf],
    );

    const closeEditor = useCallback(() => setEditorKey(null), []);

    /* ------------------------------------------------------------ */
    /* Arrow navigation                                               */
    /* ------------------------------------------------------------ */
    const pageDays = Math.max(1, Math.floor(viewportWidth / stride));
    const scrollByStep = useCallback(
      (direction: 1 | -1) => {
        if (scrollStep === 'week') {
          const first = dateAt(Math.round(scrollLeft / stride));
          const target =
            direction > 0
              ? startOfWeek(addDays(first, 7), weekStartsOn)
              : startOfWeek(addDays(first, -1), weekStartsOn);
          scrollToIndex(indexOf(target), 'smooth', 'start');
          return;
        }
        const days = scrollStep === 'day' ? 1 : scrollStep === 'page' ? pageDays : scrollStep;
        const current = viewportRef.current?.scrollLeft ?? scrollLeft;
        scrollToLeft(Math.max(0, Math.min(maxScroll, current + direction * days * stride)), 'smooth');
      },
      [scrollStep, dateAt, scrollLeft, stride, weekStartsOn, scrollToIndex, indexOf, pageDays, maxScroll, scrollToLeft],
    );
    const scrollPrev = useCallback(() => scrollByStep(-1), [scrollByStep]);
    const scrollNext = useCallback(() => scrollByStep(1), [scrollByStep]);
    const goToToday = useCallback(() => {
      scrollToIndex(indexOf(clampDate(today, min, max)), 'smooth');
      setFocusedKey(todayKey);
    }, [scrollToIndex, indexOf, today, min, max, todayKey]);

    useImperativeHandle(
      ref,
      (): HorizontalCalendarHandle => ({
        scrollToDate: (date, options) =>
          scrollToIndex(
            indexOf(clampDate(toDate(date), min, max)),
            options?.behavior ?? 'smooth',
            options?.align ?? 'center',
          ),
        scrollToToday: (behavior = 'smooth') => scrollToIndex(indexOf(clampDate(today, min, max)), behavior),
        scrollByDays: (days, behavior = 'smooth') => {
          const current = viewportRef.current?.scrollLeft ?? 0;
          scrollToLeft(Math.max(0, Math.min(maxScroll, current + days * stride)), behavior);
        },
        scrollPrev,
        scrollNext,
        openEditor: (date) => openEditor(toDate(date)),
        closeEditor,
        reloadMarks: reload,
        getVisibleRange: () => visibleRange,
      }),
      [scrollToIndex, indexOf, min, max, today, maxScroll, stride, scrollToLeft, scrollPrev, scrollNext, openEditor, closeEditor, reload, visibleRange],
    );

    /* ------------------------------------------------------------ */
    /* Wheel → horizontal scroll (non-passive to allow preventDefault) */
    /* ------------------------------------------------------------ */
    useEffect(() => {
      const el = viewportRef.current;
      if (!el || !wheelScroll) return;
      const onWheel = (e: WheelEvent) => {
        if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
        const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * el.clientWidth : e.deltaY;
        const atStart = el.scrollLeft <= 0 && delta < 0;
        const atEnd = el.scrollLeft >= el.scrollWidth - el.clientWidth - 1 && delta > 0;
        if (atStart || atEnd) return; // let the page scroll
        e.preventDefault();
        el.scrollLeft += delta;
      };
      el.addEventListener('wheel', onWheel, { passive: false });
      return () => el.removeEventListener('wheel', onWheel);
    }, [wheelScroll]);

    /* ------------------------------------------------------------ */
    /* Pointer: drag-to-scroll (mouse) and long-press (touch/pen)     */
    /* ------------------------------------------------------------ */
    const pointerRef = useRef<{
      id: number;
      x: number;
      y: number;
      scroll: number;
      dragging: boolean;
      longPressTimer: ReturnType<typeof setTimeout> | null;
    } | null>(null);
    const suppressClickRef = useRef(false);
    const [isDragging, setIsDragging] = useState(false);

    const dateFromEventTarget = (target: EventTarget | null): Date | null => {
      const cell = (target as HTMLElement | null)?.closest?.('[data-date]') as HTMLElement | null;
      return cell?.dataset.date ? toDate(cell.dataset.date) : null;
    };

    const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      suppressClickRef.current = false;
      const el = viewportRef.current;
      if (!el) return;
      const state = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        scroll: el.scrollLeft,
        dragging: false,
        longPressTimer: null as ReturnType<typeof setTimeout> | null,
      };
      if (editable && e.pointerType !== 'mouse') {
        const date = dateFromEventTarget(e.target);
        if (date) {
          state.longPressTimer = setTimeout(() => {
            suppressClickRef.current = true;
            openEditor(date);
          }, LONG_PRESS_MS);
        }
      }
      pointerRef.current = state;
    };

    const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
      const p = pointerRef.current;
      if (!p || p.id !== e.pointerId) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      if (p.longPressTimer && Math.hypot(dx, dy) > 8) {
        clearTimeout(p.longPressTimer);
        p.longPressTimer = null;
      }
      if (!dragScroll || e.pointerType !== 'mouse') return; // touch scrolls natively
      if (!p.dragging && Math.abs(dx) > DRAG_THRESHOLD) {
        p.dragging = true;
        setIsDragging(true);
        setHoverKey(null);
        viewportRef.current?.setPointerCapture?.(e.pointerId);
      }
      if (p.dragging && viewportRef.current) viewportRef.current.scrollLeft = p.scroll - dx;
    };

    const endPointer = (e: ReactPointerEvent<HTMLDivElement>) => {
      const p = pointerRef.current;
      if (!p || p.id !== e.pointerId) return;
      if (p.longPressTimer) clearTimeout(p.longPressTimer);
      if (p.dragging) {
        suppressClickRef.current = true;
        setIsDragging(false);
        viewportRef.current?.releasePointerCapture?.(e.pointerId);
      }
      pointerRef.current = null;
    };

    /* ------------------------------------------------------------ */
    /* Day state                                                      */
    /* ------------------------------------------------------------ */
    const buildState = (date: Date): DayState => {
      const key = toDateKey(date);
      return {
        date,
        key,
        isToday: key === todayKey,
        isSelected: key === selectedKey,
        isFocused: keyboardFocus && key === focusedKey,
        isDisabled: isDisabled(date, key),
        isWeekend: isWeekendDate(date),
        isFirstOfMonth: date.getDate() === 1,
        isPast: key < todayKey,
        marks: marksByDay.get(key) ?? [],
        isLoadingMarks: loadingMonths.has(key.slice(0, 7)),
        labels: {
          weekday: formatDate(date, locale, { weekday: weekdayFormat }),
          day: formatDate(date, locale, { day: 'numeric' }),
          month: formatDate(date, locale, { month: 'short' }),
        },
      };
    };

    const onClick = (e: ReactMouseEvent<HTMLDivElement>) => {
      if (suppressClickRef.current) {
        suppressClickRef.current = false;
        return;
      }
      const date = dateFromEventTarget(e.target);
      if (!date) return;
      const state = buildState(date);
      onDayClick?.(date, state);
      if (!state.isDisabled) select(date);
      else setFocusedKey(state.key);
    };

    /* ------------------------------------------------------------ */
    /* Keyboard                                                       */
    /* ------------------------------------------------------------ */
    const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
      if (e.target !== e.currentTarget) return;
      const focused = toDate(focusedKey);
      let handled = true;
      switch (e.key) {
        case 'ArrowLeft':
          moveFocus(addDays(focused, e.shiftKey ? -7 : -1));
          break;
        case 'ArrowRight':
          moveFocus(addDays(focused, e.shiftKey ? 7 : 1));
          break;
        case 'PageUp':
          moveFocus(e.shiftKey ? addMonths(focused, -1) : addDays(focused, -7));
          break;
        case 'PageDown':
          moveFocus(e.shiftKey ? addMonths(focused, 1) : addDays(focused, 7));
          break;
        case 'Home':
          moveFocus(today);
          break;
        case 'Enter':
        case ' ':
          select(focused);
          break;
        case 'e':
        case 'E':
          if (editable) openEditor(focused);
          else handled = false;
          break;
        case 'Escape':
          if (editorKey) closeEditor();
          else handled = false;
          break;
        default:
          handled = false;
      }
      if (handled) {
        e.preventDefault();
        setKeyboardFocus(true);
      }
    };

    /* ------------------------------------------------------------ */
    /* Rendering                                                      */
    /* ------------------------------------------------------------ */
    const themeClasses = useMemo(() => getThemeClasses(theme), [theme]);
    const classes: ThemeClasses = useMemo(() => {
      if (!classNames) return themeClasses;
      const merged = { ...themeClasses };
      (Object.keys(classNames) as Array<keyof typeof classNames>).forEach((k) => {
        merged[k] = cn(themeClasses[k], classNames[k]);
      });
      return merged;
    }, [themeClasses, classNames]);

    const cells = [];
    for (let i = renderStart; i <= renderEnd; i++) {
      const date = dateAt(i);
      const state = buildState(date);
      const fullLabel = formatDate(date, locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      const notes = state.marks.length
        ? `${state.marks.length} note${state.marks.length > 1 ? 's' : ''}: ${state.marks.map((m) => m.title).join(', ')}`
        : null;
      cells.push(
        <DayCell
          key={state.key}
          id={`${baseId}-${state.key}`}
          state={state}
          left={EDGE_PAD + i * stride}
          width={cellWidth}
          classes={classes}
          snap={snap && !isDragging}
          posInSet={i + 1}
          setSize={totalDays}
          ariaLabel={[fullLabel, state.isToday ? todayLabel : null, notes].filter(Boolean).join(', ')}
          showMonth={showMonthInEveryDay || (showMonthOnFirstDay && state.isFirstOfMonth)}
          markDisplay={markDisplay}
          maxVisibleMarks={maxVisibleMarks}
          renderDay={renderDay}
          renderMarks={renderMarks}
        />,
      );
    }

    // Popover anchoring: x-center of a day relative to the body container.
    const anchorFor = (key: string) =>
      viewportLeft + EDGE_PAD + indexOf(toDate(key)) * stride - scrollLeft + cellWidth / 2;
    const inView = (x: number) => x >= viewportLeft && x <= viewportLeft + viewportWidth;

    const tooltipKey = editorKey || isDragging ? null : (hoverKey ?? (keyboardFocus ? focusedKey : null));
    const tooltipMarks = tooltipKey ? marksByDay.get(tooltipKey) : undefined;

    const handleAdd = (input: CalendarMarkInput) => {
      const mark: CalendarMark = { ...input, id: input.id ?? generateId(), date: toDateKey(toDate(input.date)) };
      cacheUpsert(mark);
      onMarkAdd?.(mark);
    };
    const handleUpdate = (mark: CalendarMark) => {
      cacheUpsert(mark);
      onMarkUpdate?.(mark);
    };
    const handleDelete = (mark: CalendarMark) => {
      cacheRemove(mark);
      onMarkDelete?.(mark);
    };

    const monthLabel = formatDate(dateAt(centerIndex), locale, { month: 'long', year: 'numeric' });
    const canScrollPrev = scrollLeft > 1;
    const canScrollNext = scrollLeft < maxScroll - 1;

    const rootStyle = {
      '--hc-a': accentColor ?? 'var(--hc-accent, #4f46e5)',
      '--hc-a-fg': accentForeground ?? 'var(--hc-accent-foreground, #ffffff)',
      '--hc-a-soft': 'color-mix(in oklab, var(--hc-a) 14%, transparent)',
      ...style,
    } as CSSProperties;

    const fadeMask = fadeEdges
      ? cn(
          canScrollPrev && canScrollNext && 'mask-[linear-gradient(to_right,transparent,black_24px,black_calc(100%-24px),transparent)]',
          canScrollPrev && !canScrollNext && 'mask-[linear-gradient(to_right,transparent,black_24px)]',
          !canScrollPrev && canScrollNext && 'mask-[linear-gradient(to_left,transparent,black_24px)]',
        )
      : '';

    return (
      <div
        className={cn(
          classes.root,
          sizing.fontClass,
          colorScheme === 'dark' && 'dark',
          colorScheme === 'light' && 'light',
          className,
        )}
        style={rootStyle}
        data-hc-root=""
        data-theme={theme}
        data-hc-scheme={colorScheme}
      >
        {showHeader &&
          (renderHeader ? (
            renderHeader({ monthLabel, visibleRange, scrollPrev, scrollNext, goToToday, canScrollPrev, canScrollNext })
          ) : (
            <div className={classes.header}>
              <h2 className={classes.monthLabel} aria-live="polite">
                {monthLabel}
              </h2>
              <div className={classes.headerActions}>
                {showTodayButton && (
                  <button type="button" className={classes.todayButton} onClick={goToToday}>
                    {todayLabel}
                  </button>
                )}
              </div>
            </div>
          ))}

        <div ref={bodyRef} className={classes.body}>
          {showArrows && (
            <button
              type="button"
              className={cn(classes.arrow, classes.arrowPrev)}
              onClick={scrollPrev}
              disabled={!canScrollPrev}
              aria-label="Scroll to earlier dates"
              aria-controls={`${baseId}-listbox`}
            >
              {prevIcon ?? <ChevronLeft />}
            </button>
          )}

          <div
            ref={viewportRef}
            id={`${baseId}-listbox`}
            role="listbox"
            aria-label={ariaLabel}
            aria-orientation="horizontal"
            aria-activedescendant={`${baseId}-${focusedKey}`}
            tabIndex={0}
            className={cn(
              classes.viewport,
              'py-2',
              snap && !isDragging && 'snap-x snap-proximity',
              dragScroll && 'cursor-grab',
              isDragging && 'cursor-grabbing select-none',
              fadeMask,
            )}
            onScroll={onScroll}
            onClick={onClick}
            onDoubleClick={(e) => {
              const date = dateFromEventTarget(e.target);
              if (date && editable) openEditor(date);
            }}
            onContextMenu={(e) => {
              const date = dateFromEventTarget(e.target);
              if (date && editable) {
                e.preventDefault();
                openEditor(date);
              }
            }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endPointer}
            onPointerCancel={endPointer}
            onMouseOver={(e) => {
              if (!showMarkTooltip || pointerRef.current?.dragging) return;
              const date = dateFromEventTarget(e.target);
              setHoverKey(date ? toDateKey(date) : null);
            }}
            onMouseLeave={() => setHoverKey(null)}
            onKeyDown={onKeyDown}
            onFocus={(e) => {
              if (e.target !== e.currentTarget) return;
              let visible = true;
              try {
                visible = e.currentTarget.matches(':focus-visible');
              } catch {
                /* very old browsers */
              }
              setKeyboardFocus(visible);
              const idx = indexOf(toDate(focusedKey));
              if (idx < firstVisible || idx > lastVisible) setFocusedKey(toDateKey(dateAt(centerIndex)));
            }}
            onBlur={() => setKeyboardFocus(false)}
          >
            <div className={cn('relative', sizing.heightClass)} style={{ width: contentWidth }}>
              {cells}
            </div>
          </div>

          {showArrows && (
            <button
              type="button"
              className={cn(classes.arrow, classes.arrowNext)}
              onClick={scrollNext}
              disabled={!canScrollNext}
              aria-label="Scroll to later dates"
              aria-controls={`${baseId}-listbox`}
            >
              {nextIcon ?? <ChevronRight />}
            </button>
          )}

          {showMarkTooltip && tooltipKey && tooltipMarks && tooltipMarks.length > 0 && (
            <Popover
              anchorX={anchorFor(tooltipKey)}
              containerWidth={bodyWidth}
              hidden={!inView(anchorFor(tooltipKey))}
              className={classes.tooltip}
              role="tooltip"
            >
              {renderTooltip ? (
                renderTooltip(tooltipMarks, toDate(tooltipKey))
              ) : (
                <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                  {tooltipMarks.map((m) => (
                    <li key={m.id} className="flex items-start gap-2">
                      <span
                        className="mt-1 block size-2 shrink-0 rounded-full"
                        style={{ background: m.color ?? 'var(--hc-a-text)' }}
                      />
                      <span className="min-w-0">
                        <span className="block font-semibold">{m.title}</span>
                        {m.description && <span className="block opacity-75">{m.description}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Popover>
          )}

          {editable && editorKey && (
            <Popover
              anchorX={anchorFor(editorKey)}
              containerWidth={bodyWidth}
              hidden={!inView(anchorFor(editorKey))}
              className={classes.editor}
              caretClassName="border-l border-t border-zinc-200 dark:border-zinc-700"
              role="dialog"
              aria-label="Edit notes"
            >
              <MarkEditor
                key={editorKey}
                date={toDate(editorKey)}
                marks={marksByDay.get(editorKey) ?? []}
                colors={markColors}
                locale={locale}
                onAdd={handleAdd}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
                onClose={() => {
                  closeEditor();
                  viewportRef.current?.focus({ preventScroll: true });
                }}
              />
            </Popover>
          )}
        </div>
      </div>
    );
  },
);
