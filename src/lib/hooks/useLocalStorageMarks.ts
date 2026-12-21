import { useCallback, useEffect, useState } from 'react';
import type { CalendarMark, CalendarMarkInput } from '../types';
import { toDate, toDateKey } from '../utils/date';
import { generateId } from '../utils/id';

type StoredMark = Omit<CalendarMark, 'date'> & { date: string };

const isBrowser = typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

function read(storageKey: string, fallback: CalendarMark[]): CalendarMark[] {
  if (!isBrowser) return fallback;
  try {
    const raw = window.localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as StoredMark[]) : fallback;
  } catch {
    return fallback;
  }
}

function serialize(mark: CalendarMark | CalendarMarkInput): StoredMark {
  return { ...mark, id: mark.id ?? generateId(), date: toDateKey(toDate(mark.date)) };
}

/**
 * Zero-backend persistence for marks. Wire it straight into the calendar:
 *
 * ```tsx
 * const { marks, addMark, updateMark, deleteMark } = useLocalStorageMarks('my-cal');
 * <HorizontalCalendar marks={marks} editable onMarkAdd={addMark} onMarkUpdate={updateMark} onMarkDelete={deleteMark} />
 * ```
 *
 * SSR-safe, and stays in sync across browser tabs.
 */
export function useLocalStorageMarks(storageKey = 'react-horizontal-calendar:marks', initialMarks: CalendarMark[] = []) {
  const [marks, setMarksState] = useState<CalendarMark[]>(() => read(storageKey, initialMarks.map(serialize)));

  const setMarks = useCallback(
    (updater: CalendarMark[] | ((prev: CalendarMark[]) => CalendarMark[])) => {
      setMarksState((prev) => {
        const next = (typeof updater === 'function' ? updater(prev) : updater).map(serialize);
        if (isBrowser) {
          try {
            window.localStorage.setItem(storageKey, JSON.stringify(next));
          } catch {
            /* quota exceeded or private mode: keep in-memory state */
          }
        }
        return next;
      });
    },
    [storageKey],
  );

  useEffect(() => {
    if (!isBrowser) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === storageKey) setMarksState(read(storageKey, []));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [storageKey]);

  const addMark = useCallback(
    (mark: CalendarMarkInput) => setMarks((prev) => [...prev, serialize(mark) as CalendarMark]),
    [setMarks],
  );
  const updateMark = useCallback(
    (mark: CalendarMark) => setMarks((prev) => prev.map((m) => (m.id === mark.id ? mark : m))),
    [setMarks],
  );
  const deleteMark = useCallback(
    (mark: Pick<CalendarMark, 'id'>) => setMarks((prev) => prev.filter((m) => m.id !== mark.id)),
    [setMarks],
  );
  const clearMarks = useCallback(() => setMarks([]), [setMarks]);

  return { marks, setMarks, addMark, updateMark, deleteMark, clearMarks };
}
