import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { HorizontalCalendar } from './HorizontalCalendar';
import type { CalendarMark } from '../types';

// jsdom has no layout: give the viewport a width so days get rendered.
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 600 });
  Element.prototype.scrollTo = function (this: Element, opts?: ScrollToOptions | number) {
    if (typeof opts === 'object' && opts?.left !== undefined) (this as HTMLElement).scrollLeft = opts.left;
  } as Element['scrollTo'];
});
afterEach(cleanup);

const TODAY = '2026-12-21';
const day = (key: string) => document.querySelector(`[data-date="${key}"]`) as HTMLElement;

describe('<HorizontalCalendar />', () => {
  it('renders a window of days around today and selects today by default', () => {
    render(<HorizontalCalendar today={TODAY} locale="en-US" />);
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(day(TODAY).getAttribute('aria-current')).toBe('date');
    expect(day(TODAY).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('December 2026')).toBeTruthy();
    // virtualized: far-away days are not in the DOM
    expect(day('2027-06-01')).toBeNull();
  });

  it('selects a day on click and calls onDateChange', () => {
    const onDateChange = vi.fn();
    render(<HorizontalCalendar today={TODAY} onDateChange={onDateChange} />);
    fireEvent.click(day('2026-12-23'));
    expect(onDateChange).toHaveBeenCalledTimes(1);
    expect(onDateChange.mock.calls[0][0].getDate()).toBe(23);
    expect(day('2026-12-23').getAttribute('aria-selected')).toBe('true');
  });

  it('respects controlled selectedDate', () => {
    const { rerender } = render(<HorizontalCalendar today={TODAY} selectedDate="2026-12-20" />);
    fireEvent.click(day('2026-12-23'));
    expect(day('2026-12-20').getAttribute('aria-selected')).toBe('true');
    rerender(<HorizontalCalendar today={TODAY} selectedDate="2026-12-23" />);
    expect(day('2026-12-23').getAttribute('aria-selected')).toBe('true');
  });

  it('does not select disabled days', () => {
    const onDateChange = vi.fn();
    render(
      <HorizontalCalendar today={TODAY} onDateChange={onDateChange} disabledWeekdays={[0, 6]} disabledDates={['2026-12-22']} />,
    );
    fireEvent.click(day('2026-12-26')); // Saturday
    fireEvent.click(day('2026-12-22'));
    expect(onDateChange).not.toHaveBeenCalled();
    expect(day('2026-12-26').getAttribute('aria-disabled')).toBe('true');
  });

  it('shows marks in the accessible label', () => {
    const marks: CalendarMark[] = [
      { id: '1', date: '2026-12-24', title: 'Party' },
      { id: '2', date: '2026-12-24', title: 'Gifts' },
    ];
    render(<HorizontalCalendar today={TODAY} marks={marks} locale="en-US" />);
    expect(day('2026-12-24').getAttribute('aria-label')).toContain('2 notes: Party, Gifts');
  });

  it('loads marks per month through loadMarks', async () => {
    vi.useFakeTimers();
    const loadMarks = vi.fn(async ({ start }: { start: Date }) =>
      start.getMonth() === 11 ? [{ id: 'x', date: '2026-12-25', title: 'Xmas' }] : [],
    );
    render(<HorizontalCalendar today={TODAY} loadMarks={loadMarks} />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    const months = loadMarks.mock.calls.map(([r]) => r.start.getMonth());
    expect(new Set(months).size).toBe(months.length); // no duplicate requests
    expect(months).toContain(11);
    expect(day('2026-12-25').getAttribute('aria-label')).toContain('Xmas');
    vi.useRealTimers();
  });

  it('moves focus with the keyboard and selects with Enter', () => {
    const onDateChange = vi.fn();
    render(<HorizontalCalendar today={TODAY} onDateChange={onDateChange} />);
    const listbox = screen.getByRole('listbox');
    fireEvent.keyDown(listbox, { key: 'ArrowRight' });
    fireEvent.keyDown(listbox, { key: 'ArrowRight' });
    expect(listbox.getAttribute('aria-activedescendant')).toMatch(/2026-12-23$/);
    fireEvent.keyDown(listbox, { key: 'Enter' });
    expect(onDateChange.mock.calls[0][0].getDate()).toBe(23);
  });

  it('adds a note with the built-in editor', () => {
    const onMarkAdd = vi.fn();
    render(<HorizontalCalendar today={TODAY} editable onMarkAdd={onMarkAdd} />);
    fireEvent.doubleClick(day('2026-12-22'));
    const input = screen.getByLabelText('Title');
    fireEvent.change(input, { target: { value: 'Lunch' } });
    fireEvent.submit(input.closest('form')!);
    expect(onMarkAdd).toHaveBeenCalledWith(expect.objectContaining({ title: 'Lunch', date: '2026-12-22' }));
    expect(onMarkAdd.mock.calls[0][0].id).toBeTruthy();
  });

  it('merges classNames overrides', () => {
    render(<HorizontalCalendar today={TODAY} classNames={{ monthLabel: 'text-red-500' }} />);
    const label = screen.getByText('December 2026');
    expect(label.className).toContain('text-red-500');
    expect(label.className).not.toContain('text-zinc-900 ');
  });
});
