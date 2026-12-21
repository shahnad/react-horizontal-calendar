import { memo, type ReactNode } from 'react';
import type { CalendarMark, DayState, MarkDisplay } from '../types';
import type { ThemeClasses } from '../themes';
import { cn } from '../utils/cn';

interface DayCellProps {
  state: DayState;
  id: string;
  left: number;
  width: number;
  classes: ThemeClasses;
  snap: boolean;
  posInSet: number;
  setSize: number;
  ariaLabel: string;
  showMonth: boolean;
  markDisplay: MarkDisplay;
  maxVisibleMarks: number;
  renderDay?: (state: DayState) => ReactNode;
  renderMarks?: (marks: CalendarMark[], state: DayState) => ReactNode;
}

function Marks({
  state,
  classes,
  display,
  max,
}: {
  state: DayState;
  classes: ThemeClasses;
  display: MarkDisplay;
  max: number;
}) {
  const { marks, isLoadingMarks, isSelected } = state;
  if (display === 'none') return null;

  if (marks.length === 0) {
    return (
      <span className={classes.marks} aria-hidden>
        {isLoadingMarks && <span className={classes.markSkeleton} />}
      </span>
    );
  }

  if (display === 'badge') {
    return (
      <span className={classes.markBadge} style={{ background: marks[0].color ?? 'var(--hc-a-text)' }} aria-hidden>
        {marks.length}
      </span>
    );
  }

  const shown = marks.slice(0, max);
  const overflow = marks.length - shown.length;

  if (display === 'bar') {
    return (
      <span className={cn(classes.marks, 'w-3/5 gap-0.5')} aria-hidden>
        {shown.map((m) => (
          <span key={m.id} className={classes.markBar} style={{ background: m.color ?? 'var(--hc-a-text)' }} />
        ))}
      </span>
    );
  }

  return (
    <span className={classes.marks} aria-hidden>
      {shown.map((m) => (
        <span
          key={m.id}
          className={cn(classes.markDot, isSelected && 'ring-1 ring-(--hc-a-fg)')}
          style={{ background: m.color ?? 'var(--hc-a-text)' }}
        />
      ))}
      {overflow > 0 && <span className="text-[9px] leading-none font-bold opacity-80">+{overflow}</span>}
    </span>
  );
}

function DayCellImpl({
  state,
  id,
  left,
  width,
  classes,
  snap,
  posInSet,
  setSize,
  ariaLabel,
  showMonth,
  markDisplay,
  maxVisibleMarks,
  renderDay,
  renderMarks,
}: DayCellProps) {
  const { isToday, isSelected, isDisabled, isWeekend, isPast, isFocused, marks, labels } = state;

  return (
    <div
      id={id}
      role="option"
      aria-selected={isSelected}
      aria-disabled={isDisabled || undefined}
      aria-current={isToday ? 'date' : undefined}
      aria-label={ariaLabel}
      aria-posinset={posInSet}
      aria-setsize={setSize}
      data-date={state.key}
      data-today={isToday || undefined}
      data-selected={isSelected || undefined}
      data-disabled={isDisabled || undefined}
      className={cn(classes.day, snap && 'snap-center', isDisabled && 'cursor-not-allowed')}
      style={{ left, width }}
    >
      {renderDay ? (
        renderDay(state)
      ) : (
        <div
          className={cn(
            classes.dayInner,
            isWeekend && classes.dayWeekend,
            isPast && classes.dayPast,
            marks.length > 0 && classes.dayHasMarks,
            isToday && classes.dayToday,
            isSelected && classes.daySelected,
            isDisabled && classes.dayDisabled,
            isFocused && classes.dayFocused,
          )}
        >
          {showMonth && <span className={classes.monthTag}>{labels.month}</span>}
          <span className={cn(classes.weekday, isSelected && classes.weekdaySelected)}>{labels.weekday}</span>
          <span
            className={cn(
              classes.dayNumber,
              isToday && classes.dayNumberToday,
              isSelected && classes.dayNumberSelected,
            )}
          >
            {labels.day}
          </span>
          {renderMarks ? (
            renderMarks(marks, state)
          ) : (
            <Marks state={state} classes={classes} display={markDisplay} max={maxVisibleMarks} />
          )}
        </div>
      )}
    </div>
  );
}

export const DayCell = memo(DayCellImpl);
