# react-horizontal-calendar

[![npm version](https://img.shields.io/npm/v/react-horizontal-calendar.svg)](https://www.npmjs.com/package/react-horizontal-calendar)
[![npm downloads](https://img.shields.io/npm/dm/react-horizontal-calendar.svg)](https://www.npmjs.com/package/react-horizontal-calendar)
[![bundle size](https://img.shields.io/bundlephobia/minzip/react-horizontal-calendar)](https://bundlephobia.com/package/react-horizontal-calendar)
[![license](https://img.shields.io/npm/l/react-horizontal-calendar.svg)](./LICENSE)

**[🎮 Live demo](https://shahnad.github.io/react-horizontal-calendar/)** · [⚡ StackBlitz](https://stackblitz.com/github/shahnad/react-horizontal-calendar/tree/main/examples/basic?file=src%2FApp.jsx) · [📦 CodeSandbox](https://codesandbox.io/s/github/shahnad/react-horizontal-calendar/tree/main/examples/basic?file=/src/App.jsx) · [🧪 No-build / JSFiddle](https://shahnad.github.io/react-horizontal-calendar/cdn/)

A horizontal date strip for React that scrolls infinitely and only renders the visible days. Styled with **Tailwind CSS**.

- 📅 Real dates and weekdays; scroll left into the past and right into the future (virtualized, so only visible days are rendered)
- 🖱️ Mouse wheel, drag-to-scroll, touch swipe, arrow buttons (day / week / page), and a **Today** button
- 📌 **Marked dates** (notes / events) shown as dots, badges, or bars, with hover tooltips
- ⏳ **Async loading** with `loadMarks`: fetched month-by-month as you scroll, cached, abortable
- ✏️ Optional **built-in note editor**: double-click, right-click, long-press, or press <kbd>E</kbd>
- 💾 `useLocalStorageMarks()` hook for zero-backend persistence
- 🎨 4 themes, 3 sizes, accent color, dark mode, `classNames` overrides for every part (merged with `tailwind-merge`), render props
- 🌍 Any locale through `Intl`, configurable week start
- ♿ Keyboard navigation and ARIA listbox semantics
- 🧩 Controlled or uncontrolled, imperative `ref` API, TypeScript types, no date library needed, SSR-safe

## Live demo

| | |
| --- | --- |
| 🎮 **Full playground** (all themes and options) | [shahnad.github.io/react-horizontal-calendar](https://shahnad.github.io/react-horizontal-calendar/) |
| ⚡ **StackBlitz** (edit in the browser) | [![Open in StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/shahnad/react-horizontal-calendar/tree/main/examples/basic?file=src%2FApp.jsx) |
| 📦 **CodeSandbox** | [![Edit in CodeSandbox](https://codesandbox.io/static/img/play-codesandbox.svg)](https://codesandbox.io/s/github/shahnad/react-horizontal-calendar/tree/main/examples/basic?file=/src/App.jsx) |
| 🧪 **No-build / JSFiddle / CodePen** | [Live page](https://shahnad.github.io/react-horizontal-calendar/cdn/) · [source](https://github.com/shahnad/react-horizontal-calendar/blob/main/examples/cdn/index.html): paste it into the HTML panel of [JSFiddle](https://jsfiddle.net/) or [CodePen](https://codepen.io/pen/) |

## Install

```bash
npm i react-horizontal-calendar
```

### Styles: choose ONE option

**A. Your app does _not_ use Tailwind.** Import the precompiled stylesheet (≈24 kB, no CSS reset):

```ts
import 'react-horizontal-calendar/style.css';
```

**B. Your app uses Tailwind v4.** Don't import `style.css`. Let your Tailwind build generate the classes by adding the package to your sources:

```css
/* app.css */
@import 'tailwindcss';
@source '../node_modules/react-horizontal-calendar/dist';
```

> Don't combine A and B. Two copies of the same utilities can override each other's `dark:` and `hover:` variants.

## Quick start

```tsx
import { useState } from 'react';
import { HorizontalCalendar, useLocalStorageMarks } from 'react-horizontal-calendar';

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
    />
  );
}
```

## Marked dates

```ts
interface CalendarMark {
  id: string;
  date: Date | string; // Date or 'YYYY-MM-DD'
  title: string;
  description?: string;
  color?: string; // any CSS color
  type?: string;
  data?: unknown;
}
```

### Static

```tsx
<HorizontalCalendar
  marks={[
    { id: '1', date: '2026-12-25', title: 'Christmas', color: '#ef4444' },
    { id: '2', date: '2026-12-31', title: 'NYE party', description: '9pm at Sam’s' },
  ]}
  markDisplay="dots" // 'dots' | 'badge' | 'bar' | 'none'
/>
```

### Async (from your API)

`loadMarks` is called **once per month** as months scroll into view. The request is debounced, cached, and aborted on unmount. Results are merged with `marks`.

```tsx
<HorizontalCalendar
  loadMarks={async ({ start, end }, signal) => {
    const res = await fetch(`/api/events?from=${toDateKey(start)}&to=${toDateKey(end)}`, { signal });
    return res.json();
  }}
  onMarksLoadError={(err, range) => console.warn(err, range)}
/>
```

While a month is loading, its days show a pulsing skeleton dot. Call `ref.current.reloadMarks()` to clear the cache.
When you use `loadMarks` together with `editable`, edits update the cache right away (optimistically). Save them to your API in `onMarkAdd` / `onMarkUpdate` / `onMarkDelete`.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `selectedDate` | `Date \| string \| null` | – | Controlled selection |
| `defaultSelectedDate` | `Date \| string \| null` | today | Uncontrolled initial selection |
| `onDateChange` | `(date) => void` | – | Fired when a day is selected |
| `onDayClick` | `(date, state) => void` | – | Fired for every click, disabled days included |
| `minDate` / `maxDate` | `Date \| string` | ±10 years | Scrollable range |
| `disabledDates` | `(Date\|string)[] \| (date) => boolean` | – | Days that can't be selected |
| `disabledWeekdays` | `number[]` | – | e.g. `[0, 6]` for weekends |
| `disablePast` / `disableFuture` | `boolean` | `false` | |
| `weekStartsOn` | `0–6` | `0` | Used when scrolling by week |
| `initialScrollDate` | `Date \| string` | selected/today | Centered on mount |
| `today` | `Date \| string` | now | Override "today" |
| `marks` | `CalendarMark[]` | – | Static marks |
| `loadMarks` | `(range, signal) => Promise<CalendarMark[]>` | – | Async marks per month |
| `markDisplay` | `'dots' \| 'badge' \| 'bar' \| 'none'` | `'dots'` | |
| `maxVisibleMarks` | `number` | `3` | Then "+N" |
| `showMarkTooltip` | `boolean` | `true` | Hover/focus tooltip |
| `editable` | `boolean` | `false` | Built-in note editor |
| `onMarkAdd` / `onMarkUpdate` / `onMarkDelete` | `(mark) => void` | – | Editor callbacks |
| `markColors` | `string[]` | 8 colors | Editor palette |
| `theme` | `'default' \| 'minimal' \| 'pill' \| 'card'` | `'default'` | |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | |
| `dayWidth` | `number` | by size | Fixed cell width (px) |
| `visibleDays` | `number` | – | Fit exactly N days (responsive) |
| `gap` | `number` | `6` | Gap between cells (px) |
| `colorScheme` | `'light' \| 'dark' \| 'auto'` | inherit | Force a scheme, or `auto` to follow the OS |
| `accentColor` / `accentForeground` | `string` | indigo / white | Or CSS vars `--hc-accent` / `--hc-accent-foreground` |
| `showHeader` / `showArrows` / `showTodayButton` | `boolean` | `true` | |
| `showMonthOnFirstDay` / `showMonthInEveryDay` | `boolean` | `true` / `false` | |
| `weekdayFormat` | `'narrow' \| 'short' \| 'long'` | `'short'` | |
| `locale` | `string` | browser | Any BCP 47 locale |
| `todayLabel` | `string` | `'Today'` | |
| `scrollStep` | `'day' \| 'week' \| 'page' \| number` | `'week'` | Arrow-button step |
| `wheelScroll` / `dragScroll` | `boolean` | `true` | |
| `snap` | `boolean` | `false` | CSS scroll snapping |
| `fadeEdges` | `boolean` | `true` | Fade edges when more days can be scrolled |
| `centerOnSelect` | `boolean` | `true` | Center the day when it is selected |
| `overscan` | `number` | `10` | Extra days rendered on each side |
| `onVisibleRangeChange` | `(range) => void` | – | |
| `renderDay` | `(state: DayState) => ReactNode` | – | Replace a cell's content |
| `renderMarks` | `(marks, state) => ReactNode` | – | Replace the mark indicators |
| `renderHeader` | `(props) => ReactNode` | – | Replace the header |
| `renderTooltip` | `(marks, date) => ReactNode` | – | Replace the tooltip content |
| `prevIcon` / `nextIcon` | `ReactNode` | chevrons | |
| `classNames` | `Partial<CalendarClassNames>` | – | Per-part class overrides |
| `className` / `style` / `id` / `ariaLabel` | | | |

## Customizing

### Tailwind classes for every part

```tsx
<HorizontalCalendar
  classNames={{
    monthLabel: 'text-2xl font-black text-rose-600',
    dayInner: 'rounded-none border-b-4 border-transparent',
    daySelected: 'border-rose-500 bg-transparent text-rose-600 shadow-none',
    dayToday: 'underline',
    arrow: 'rounded-md',
  }}
/>
```

Available keys: `root, header, monthLabel, headerActions, todayButton, body, arrow, arrowPrev, arrowNext, viewport, day, dayInner, dayToday, daySelected, dayDisabled, dayWeekend, dayPast, dayFocused, dayHasMarks, weekday, dayNumber, monthTag, marks, markDot, markBadge, markBar, markSkeleton, tooltip, editor`.

### Fully custom cells

```tsx
<HorizontalCalendar
  renderDay={({ labels, isSelected, isToday, marks }) => (
    <div className={isSelected ? 'bg-black text-white' : ''}>
      {labels.weekday} {labels.day} {marks.length > 0 && '•'}
    </div>
  )}
/>
```

`DayState` gives you `date, key, isToday, isSelected, isFocused, isDisabled, isWeekend, isFirstOfMonth, isPast, marks, isLoadingMarks, labels`.

### Accent color with CSS only

```css
.my-calendar {
  --hc-accent: #16a34a;
  --hc-accent-foreground: #fff;
}
```

### Dark mode

Dark mode is **opt-in**, so the calendar never turns dark on a light page:

- Add a `dark` class to any ancestor (for example `<html class="dark">`, as most Tailwind apps do), or
- set `colorScheme="dark"` to force it, or `colorScheme="auto"` to follow the OS setting.
- `colorScheme="light"` (or a `.light` class) keeps a calendar light inside a dark page.

With option B (your own Tailwind build), your Tailwind `dark` variant applies.

## Imperative API

```tsx
const ref = useRef<HorizontalCalendarHandle>(null);

ref.current?.scrollToDate('2027-01-01', { behavior: 'smooth', align: 'center' });
ref.current?.scrollToToday();
ref.current?.scrollByDays(30);
ref.current?.scrollPrev(); ref.current?.scrollNext();
ref.current?.openEditor(new Date());
ref.current?.closeEditor();
ref.current?.reloadMarks();
ref.current?.getVisibleRange();
```

## Keyboard

| Key | Action |
| --- | --- |
| <kbd>←</kbd> / <kbd>→</kbd> | Previous / next day (<kbd>Shift</kbd>: week) |
| <kbd>PageUp</kbd> / <kbd>PageDown</kbd> | Previous / next week (<kbd>Shift</kbd>: month) |
| <kbd>Home</kbd> | Today |
| <kbd>Enter</kbd> / <kbd>Space</kbd> | Select the focused day |
| <kbd>E</kbd> | Open the note editor (when `editable`) |
| <kbd>Esc</kbd> | Close the editor |

## Utilities

These date helpers are exported (no date library needed): `toDateKey`, `parseDateKey`, `toDate`, `addDays`, `addMonths`, `startOfDay`, `startOfWeek`, `startOfMonth`, `endOfMonth`, `differenceInDays`, `isSameDay`, `isWeekend`, `formatDate`.

## Development

```bash
npm install
npm run dev        # playground at http://localhost:5173
npm run build:demo # static playground in demo-dist/ (deployed to GitHub Pages on push to main)
npm test           # vitest
npm run build      # dist/: ESM + CJS + .d.ts + style.css
```

To publish, add an `NPM_TOKEN` secret to the GitHub repo and create a release. The workflow runs the checks, builds, and publishes with provenance.

## Author

**Shahnad**

- Portfolio: [shahnad.github.io/portfolio](https://shahnad.github.io/portfolio/)
- GitHub: [@shahnad](https://github.com/shahnad)

Issues and pull requests are welcome at [github.com/shahnad/react-horizontal-calendar](https://github.com/shahnad/react-horizontal-calendar).

## License

[MIT](./LICENSE) © [Shahnad](https://shahnad.github.io/portfolio/)
