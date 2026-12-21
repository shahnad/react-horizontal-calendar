import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMonths,
  differenceInDays,
  isSameDay,
  parseDateKey,
  startOfWeek,
  toDate,
  toDateKey,
} from './date';

describe('date utils', () => {
  it('builds local YYYY-MM-DD keys (no UTC shift)', () => {
    expect(toDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(toDateKey(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31');
  });

  it('round-trips keys', () => {
    const d = parseDateKey('2024-02-29');
    expect(d.getFullYear()).toBe(2024);
    expect(d.getMonth()).toBe(1);
    expect(d.getDate()).toBe(29);
    expect(toDateKey(d)).toBe('2024-02-29');
    expect(toDateKey(toDate('2024-02-29T10:00:00Z'))).toBe('2024-02-29');
  });

  it('rejects invalid keys', () => {
    expect(() => parseDateKey('29/02/2024')).toThrow();
  });

  it('adds days across month/year boundaries', () => {
    expect(toDateKey(addDays(new Date(2026, 11, 30), 3))).toBe('2027-01-02');
    expect(toDateKey(addDays(new Date(2026, 2, 1), -1))).toBe('2026-02-28');
  });

  it('clamps day when adding months', () => {
    expect(toDateKey(addMonths(new Date(2026, 0, 31), 1))).toBe('2026-02-28');
    expect(toDateKey(addMonths(new Date(2024, 0, 31), 1))).toBe('2024-02-29');
  });

  it('counts calendar days, DST-safe', () => {
    expect(differenceInDays(new Date(2027, 0, 1), new Date(2026, 0, 1))).toBe(365);
    // Spans a DST change in most northern-hemisphere zones.
    expect(differenceInDays(new Date(2026, 3, 1), new Date(2026, 2, 1))).toBe(31);
    expect(differenceInDays(new Date(2026, 0, 1), new Date(2026, 0, 10))).toBe(-9);
  });

  it('finds the start of the week', () => {
    const wed = new Date(2026, 11, 23); // Wednesday
    expect(toDateKey(startOfWeek(wed, 0))).toBe('2026-12-20'); // Sunday
    expect(toDateKey(startOfWeek(wed, 1))).toBe('2026-12-21'); // Monday
  });

  it('compares days ignoring time', () => {
    expect(isSameDay(new Date(2026, 5, 1, 1), new Date(2026, 5, 1, 23))).toBe(true);
    expect(isSameDay(new Date(2026, 5, 1), null)).toBe(false);
  });
});
