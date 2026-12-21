import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CalendarMark, DateRange } from '../types';
import { addMonths, endOfMonth, startOfMonth, toDate, toDateKey, type DateKey } from '../utils/date';

/** `YYYY-MM` key for a month. */
export function monthKeyOf(date: Date): string {
  return toDateKey(date).slice(0, 7);
}

interface UseMarksOptions {
  marks?: CalendarMark[];
  loadMarks?: (range: DateRange, signal: AbortSignal) => Promise<CalendarMark[]>;
  onError?: (error: unknown, range: DateRange) => void;
  /** Range that should have its marks loaded (visible days + overscan). */
  range: DateRange | null;
  /** Debounce before requesting, so fast scrolling doesn't fire a request per month. */
  debounceMs?: number;
}

export interface UseMarksResult {
  /** All marks indexed by `YYYY-MM-DD`. */
  marksByDay: Map<DateKey, CalendarMark[]>;
  /** Months (`YYYY-MM`) currently being fetched. */
  loadingMonths: Set<string>;
  reload: () => void;
  /** Optimistic updates for the async cache (no-op without `loadMarks`). */
  cacheUpsert: (mark: CalendarMark) => void;
  cacheRemove: (mark: CalendarMark) => void;
}

/**
 * Merges static `marks` with marks fetched month-by-month from `loadMarks`.
 * Fetched months are cached; in-flight requests are aborted on unmount/reload.
 */
export function useMarks({ marks, loadMarks, onError, range, debounceMs = 150 }: UseMarksOptions): UseMarksResult {
  const [cache, setCache] = useState<Record<string, CalendarMark[]>>({});
  const [loadingMonths, setLoadingMonths] = useState<Set<string>>(() => new Set());
  const [version, setVersion] = useState(0);
  const requested = useRef(new Map<string, AbortController>());

  // Keep the latest callbacks without re-triggering effects (inline functions are common).
  const loadRef = useRef(loadMarks);
  const errorRef = useRef(onError);
  loadRef.current = loadMarks;
  errorRef.current = onError;

  const hasLoader = Boolean(loadMarks);
  const startKey = range ? toDateKey(range.start) : '';
  const endKey = range ? toDateKey(range.end) : '';

  useEffect(() => {
    if (!hasLoader || !startKey || !endKey) return;
    const timer = setTimeout(() => {
      const end = toDate(endKey);
      for (let month = startOfMonth(toDate(startKey)); month <= end; month = addMonths(month, 1)) {
        const key = monthKeyOf(month);
        if (requested.current.has(key)) continue;

        const controller = new AbortController();
        requested.current.set(key, controller);
        const monthRange: DateRange = { start: month, end: endOfMonth(month) };
        setLoadingMonths((prev) => new Set(prev).add(key));

        Promise.resolve()
          .then(() => loadRef.current!(monthRange, controller.signal))
          .then((result) => {
            if (controller.signal.aborted) return;
            setCache((prev) => ({ ...prev, [key]: result ?? [] }));
          })
          .catch((error: unknown) => {
            if (controller.signal.aborted) return;
            requested.current.delete(key); // allow a retry when scrolled into view again
            if (errorRef.current) errorRef.current(error, monthRange);
            else console.error('[react-horizontal-calendar] loadMarks failed', error);
          })
          .finally(() => {
            if (controller.signal.aborted) return;
            setLoadingMonths((prev) => {
              const next = new Set(prev);
              next.delete(key);
              return next;
            });
          });
      }
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [hasLoader, startKey, endKey, version, debounceMs]);

  // Abort everything on unmount.
  useEffect(() => {
    const map = requested.current;
    return () => {
      map.forEach((c) => c.abort());
      map.clear();
    };
  }, []);

  const reload = useCallback(() => {
    requested.current.forEach((c) => c.abort());
    requested.current.clear();
    setCache({});
    setLoadingMonths(new Set());
    setVersion((v) => v + 1);
  }, []);

  const cacheRemove = useCallback((mark: CalendarMark) => {
    setCache((prev) => {
      let changed = false;
      const next: Record<string, CalendarMark[]> = {};
      for (const [k, list] of Object.entries(prev)) {
        const filtered = list.filter((m) => m.id !== mark.id);
        if (filtered.length !== list.length) changed = true;
        next[k] = filtered;
      }
      return changed ? next : prev;
    });
  }, []);

  const cacheUpsert = useCallback(
    (mark: CalendarMark) => {
      if (!hasLoader) return;
      setCache((prev) => {
        const next: Record<string, CalendarMark[]> = {};
        for (const [k, list] of Object.entries(prev)) next[k] = list.filter((m) => m.id !== mark.id);
        const key = monthKeyOf(toDate(mark.date));
        next[key] = [...(next[key] ?? []), mark];
        return next;
      });
    },
    [hasLoader],
  );

  const marksByDay = useMemo(() => {
    // Dedupe by id; static `marks` win over cached ones with the same id.
    const byId = new Map<string, CalendarMark>();
    let anonymous = 0;
    const add = (m: CalendarMark) => byId.set(m.id ?? `__anon_${anonymous++}`, m);
    Object.values(cache).forEach((list) => list.forEach(add));
    marks?.forEach(add);

    const index = new Map<DateKey, CalendarMark[]>();
    byId.forEach((mark) => {
      const key = toDateKey(toDate(mark.date));
      const list = index.get(key);
      if (list) list.push(mark);
      else index.set(key, [mark]);
    });
    return index;
  }, [cache, marks]);

  return { marksByDay, loadingMonths, reload, cacheUpsert, cacheRemove };
}
