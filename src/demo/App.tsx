import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  HorizontalCalendar,
  addDays,
  formatDate,
  toDateKey,
  useLocalStorageMarks,
  type CalendarMark,
  type CalendarSize,
  type CalendarTheme,
  type DateRange,
  type HorizontalCalendarHandle,
  type MarkDisplay,
} from '../lib';

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

const today = new Date();
const rel = (days: number) => toDateKey(addDays(today, days));

const seedMarks: CalendarMark[] = [
  { id: 'seed-1', date: rel(0), title: 'Stand-up', description: '10:00 with the team', color: '#0ea5e9' },
  { id: 'seed-2', date: rel(2), title: 'Dentist', color: '#ef4444' },
  { id: 'seed-3', date: rel(2), title: 'Gym', color: '#10b981' },
  { id: 'seed-4', date: rel(5), title: 'Release v1.0', description: 'Publish to npm 🚀', color: '#8b5cf6' },
  { id: 'seed-5', date: rel(-3), title: 'Birthday 🎂', color: '#ec4899' },
  { id: 'seed-6', date: rel(9), title: 'Trip', color: '#f59e0b' },
  { id: 'seed-7', date: rel(9), title: 'Flight 07:40', color: '#0ea5e9' },
  { id: 'seed-8', date: rel(9), title: 'Hotel check-in', color: '#10b981' },
  { id: 'seed-9', date: rel(9), title: 'Dinner', color: '#ef4444' },
];

/** Deterministic pseudo-random generator so the fake API returns stable data. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
}

const API_TITLES = ['Team sync', 'Invoice due', 'Workshop', 'Payday', 'Review', 'Holiday', 'Deploy', 'Webinar'];
const API_COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];

/** Simulates a backend: 600ms latency, a few events per month. */
async function fakeApi(range: DateRange, signal: AbortSignal): Promise<CalendarMark[]> {
  await new Promise((resolve, reject) => {
    const t = setTimeout(resolve, 600);
    signal.addEventListener('abort', () => {
      clearTimeout(t);
      reject(new DOMException('Aborted', 'AbortError'));
    });
  });
  const rand = seeded(range.start.getFullYear() * 12 + range.start.getMonth());
  const days = range.end.getDate();
  return Array.from({ length: 6 + Math.floor(rand() * 6) }, (_, i) => {
    const d = new Date(range.start.getFullYear(), range.start.getMonth(), 1 + Math.floor(rand() * days));
    return {
      id: `api-${toDateKey(d)}-${i}`,
      date: toDateKey(d),
      title: API_TITLES[Math.floor(rand() * API_TITLES.length)],
      color: API_COLORS[Math.floor(rand() * API_COLORS.length)],
    };
  });
}

/* ------------------------------------------------------------------ */
/* UI bits                                                              */
/* ------------------------------------------------------------------ */

function Card({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">{title}</h2>
      {description && <p className="mt-1 mb-4 text-sm text-zinc-500 dark:text-zinc-400">{description}</p>}
      {children}
    </section>
  );
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: T[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{label}</span>
      <div className="flex flex-wrap gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => onChange(o)}
            className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition ${
              value === o
                ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-950 dark:text-zinc-50'
                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-sm text-zinc-700 dark:text-zinc-300">
      {label}
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 accent-indigo-600"
      />
    </label>
  );
}

function Code({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-4 text-[13px] leading-relaxed text-zinc-100">
      <code>{children}</code>
    </pre>
  );
}

const ACCENTS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#18181b'];
const LOCALES = ['en-US', 'en-GB', 'fr-FR', 'de-DE', 'ja-JP', 'hi-IN', 'ar-EG'];

/* ------------------------------------------------------------------ */
/* App                                                                  */
/* ------------------------------------------------------------------ */

export function App() {
  const [dark, setDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.classList.toggle('light', !dark);
    document.body.className = dark ? 'bg-zinc-950' : 'bg-zinc-50';
  }, [dark]);

  // Playground state
  const [theme, setTheme] = useState<CalendarTheme>('default');
  const [size, setSize] = useState<CalendarSize>('md');
  const [markDisplay, setMarkDisplay] = useState<MarkDisplay>('dots');
  const [accent, setAccent] = useState(ACCENTS[0]);
  const [locale, setLocale] = useState('en-US');
  const [weekStartsOn, setWeekStartsOn] = useState<'Sun' | 'Mon'>('Mon');
  const [fitWeek, setFitWeek] = useState(false);
  const [editable, setEditable] = useState(true);
  const [disableWeekends, setDisableWeekends] = useState(false);
  const [disablePast, setDisablePast] = useState(false);
  const [snap, setSnap] = useState(false);
  const [selected, setSelected] = useState<Date>(today);
  const [range, setRange] = useState<DateRange | null>(null);

  const calRef = useRef<HorizontalCalendarHandle>(null);
  const { marks, addMark, updateMark, deleteMark, setMarks } = useLocalStorageMarks('hc-demo-marks', seedMarks);

  const selectedMarks = useMemo(
    () => marks.filter((m) => m.date === toDateKey(selected)),
    [marks, selected],
  );

  // Async example
  const [log, setLog] = useState<string[]>([]);
  const loadMarks = useCallback(async (r: DateRange, signal: AbortSignal) => {
    setLog((l) => [`→ GET /events?month=${toDateKey(r.start).slice(0, 7)}`, ...l].slice(0, 6));
    return fakeApi(r, signal);
  }, []);

  // Habit heatmap example
  const habit = useMemo(() => {
    const rand = seeded(42);
    const map = new Map<string, number>();
    for (let i = -400; i <= 0; i++) map.set(rel(i), Math.floor(rand() * 5));
    return map;
  }, []);

  return (
    <div className="min-h-screen text-zinc-800 dark:text-zinc-100">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-10">
        {/* Hero */}
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">react-horizontal-calendar</h1>
            <p className="mt-2 max-w-xl text-zinc-500 dark:text-zinc-400">
              An infinitely scrolling, virtualized horizontal date strip for React, styled with Tailwind CSS. It
              supports marked dates, async loading, a built-in note editor, keyboard navigation, and full theming.
            </p>
            <code className="mt-3 inline-block rounded-lg bg-zinc-900 px-3 py-1.5 text-sm text-zinc-100 dark:bg-zinc-800">
              npm i react-horizontal-calendar
            </code>
          </div>
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm font-medium shadow-sm hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
          >
            {dark ? '☀️ Light' : '🌙 Dark'}
          </button>
        </header>

        {/* Playground */}
        <Card
          title="Playground"
          description={
            <>
              Scroll with the wheel, drag, swipe, or use the arrow keys. <b>Double-click</b>, <b>right-click</b>,{' '}
              <b>long-press</b>, or press <kbd>E</kbd> on a day to add notes. Notes are saved to localStorage.
            </>
          }
        >
          <HorizontalCalendar
            ref={calRef}
            selectedDate={selected}
            onDateChange={setSelected}
            theme={theme}
            size={size}
            markDisplay={markDisplay}
            accentColor={accent}
            locale={locale}
            weekStartsOn={weekStartsOn === 'Mon' ? 1 : 0}
            visibleDays={fitWeek ? 7 : undefined}
            editable={editable}
            disabledWeekdays={disableWeekends ? [0, 6] : undefined}
            disablePast={disablePast}
            snap={snap}
            marks={marks}
            onMarkAdd={addMark}
            onMarkUpdate={updateMark}
            onMarkDelete={deleteMark}
            onVisibleRangeChange={setRange}
          />

          <div className="mt-6 grid gap-6 md:grid-cols-[1fr_280px]">
            <div className="flex flex-col gap-4">
              <div className="rounded-xl bg-zinc-50 p-4 dark:bg-zinc-800/50">
                <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase">Selected</p>
                <p className="text-lg font-semibold">
                  {formatDate(selected, locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
                {selectedMarks.length > 0 ? (
                  <ul className="mt-2 flex flex-col gap-1">
                    {selectedMarks.map((m) => (
                      <li key={m.id} className="flex items-center gap-2 text-sm">
                        <span className="size-2 rounded-full" style={{ background: m.color ?? accent }} />
                        {m.title}
                        {m.description && <span className="text-zinc-500">· {m.description}</span>}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-sm text-zinc-500">No notes. Double-click the day to add one.</p>
                )}
                {range && (
                  <p className="mt-3 text-xs text-zinc-500">
                    Visible: {toDateKey(range.start)} → {toDateKey(range.end)}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  ['Jump +1 month', () => calRef.current?.scrollByDays(30)],
                  ['Jump −1 month', () => calRef.current?.scrollByDays(-30)],
                  ['Go to Jan 1 next year', () => calRef.current?.scrollToDate(new Date(today.getFullYear() + 1, 0, 1))],
                  ['Open editor (selected)', () => calRef.current?.openEditor(selected)],
                  ['Reset notes', () => setMarks(seedMarks)],
                ].map(([label, fn]) => (
                  <button
                    key={label as string}
                    type="button"
                    onClick={fn as () => void}
                    className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
                  >
                    {label as string}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <Segmented label="Theme" value={theme} options={['default', 'minimal', 'pill', 'card']} onChange={setTheme} />
              <Segmented label="Size" value={size} options={['sm', 'md', 'lg']} onChange={setSize} />
              <Segmented
                label="Mark display"
                value={markDisplay}
                options={['dots', 'badge', 'bar', 'none']}
                onChange={setMarkDisplay}
              />
              <Segmented label="Week starts on" value={weekStartsOn} options={['Sun', 'Mon']} onChange={setWeekStartsOn} />
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Accent</span>
                <div className="flex gap-2">
                  {ACCENTS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={c}
                      onClick={() => setAccent(c)}
                      className={`size-6 rounded-full ring-offset-2 dark:ring-offset-zinc-900 ${accent === c ? 'ring-2 ring-zinc-400' : ''}`}
                      style={{ background: c }}
                    />
                  ))}
                </div>
              </div>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Locale</span>
                <select
                  value={locale}
                  onChange={(e) => setLocale(e.target.value)}
                  className="rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                >
                  {LOCALES.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </label>
              <div className="flex flex-col gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
                <Toggle label="Fit exactly 7 days" checked={fitWeek} onChange={setFitWeek} />
                <Toggle label="Editable notes" checked={editable} onChange={setEditable} />
                <Toggle label="Disable weekends" checked={disableWeekends} onChange={setDisableWeekends} />
                <Toggle label="Disable past" checked={disablePast} onChange={setDisablePast} />
                <Toggle label="Snap scrolling" checked={snap} onChange={setSnap} />
              </div>
            </div>
          </div>
        </Card>

        {/* Async */}
        <Card
          title="Async loading"
          description="loadMarks is called once per month as months scroll into view. Results are cached, and in-flight requests are cancelled."
        >
          <HorizontalCalendar theme="pill" size="sm" accentColor="#0ea5e9" loadMarks={loadMarks} markDisplay="bar" />
          <div className="mt-3 rounded-lg bg-zinc-950 p-3 font-mono text-xs text-emerald-400">
            {log.length ? log.map((l, i) => <div key={i}>{l}</div>) : 'waiting…'}
          </div>
        </Card>

        {/* Custom render */}
        <Card
          title="Custom renderDay: habit heatmap"
          description="Full control over each cell. This example tints days by a value, similar to a contribution graph."
        >
          <HorizontalCalendar
            theme="minimal"
            size="sm"
            maxDate={today}
            dayWidth={36}
            gap={4}
            showArrows={false}
            accentColor="#10b981"
            renderDay={(d) => {
              const v = habit.get(d.key) ?? 0;
              const shades = ['bg-zinc-100 dark:bg-zinc-800', 'bg-emerald-200', 'bg-emerald-300', 'bg-emerald-500', 'bg-emerald-700'];
              return (
                <div className="flex h-full flex-col items-center justify-center gap-1">
                  <span className="text-[10px] text-zinc-500">{d.labels.weekday.slice(0, 1)}</span>
                  <span
                    className={`flex size-8 items-center justify-center rounded-md text-xs font-medium ${shades[v]} ${
                      v >= 3 ? 'text-white' : ''
                    } ${d.isSelected ? 'ring-2 ring-emerald-600 ring-offset-1 dark:ring-offset-zinc-900' : ''}`}
                  >
                    {d.labels.day}
                  </span>
                </div>
              );
            }}
          />
        </Card>

        {/* Class overrides */}
        <Card
          title="Tailwind class overrides"
          description="Every part accepts classes through classNames, merged with tailwind-merge so your classes win."
        >
          <HorizontalCalendar
            size="lg"
            showMonthInEveryDay
            marks={seedMarks}
            classNames={{
              monthLabel: 'text-2xl font-black text-rose-600 dark:text-rose-400',
              dayInner: 'rounded-none border-b-4 border-transparent hover:bg-rose-50 dark:hover:bg-rose-950/40',
              daySelected: 'border-rose-500 bg-transparent text-rose-600 shadow-none hover:bg-transparent',
              dayToday: 'bg-transparent text-zinc-900 underline dark:text-white',
              arrow: 'rounded-md border-rose-200 text-rose-600',
              todayButton: 'border-rose-200 text-rose-600',
            }}
            accentColor="#e11d48"
          />
        </Card>

        {/* Usage */}
        <Card title="Usage">
          <Code>{`import { HorizontalCalendar, useLocalStorageMarks } from 'react-horizontal-calendar';
import 'react-horizontal-calendar/style.css'; // skip if your app already uses Tailwind (see README)

export function MyCalendar() {
  const [date, setDate] = useState(new Date());
  const { marks, addMark, updateMark, deleteMark } = useLocalStorageMarks('my-notes');

  return (
    <HorizontalCalendar
      selectedDate={date}
      onDateChange={setDate}
      marks={marks}
      editable
      onMarkAdd={addMark}
      onMarkUpdate={updateMark}
      onMarkDelete={deleteMark}
      theme="pill"
      accentColor="#4f46e5"
    />
  );
}`}</Code>
        </Card>

        <footer className="pb-6 text-center text-xs text-zinc-400">MIT © <a className="underline" href="https://shahnad.github.io/portfolio/">Shahnad</a> · <a className="underline" href="https://github.com/shahnad">GitHub</a></footer>
      </div>
    </div>
  );
}

