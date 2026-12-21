import { useState } from 'react';
import { HorizontalCalendar, addDays, formatDate, toDateKey, useLocalStorageMarks } from 'react-horizontal-calendar';

const today = new Date();
const rel = (n) => toDateKey(addDays(today, n));

const seed = [
  { id: '1', date: rel(0), title: 'Stand-up', description: '10:00 with the team', color: '#0ea5e9' },
  { id: '2', date: rel(2), title: 'Dentist', color: '#ef4444' },
  { id: '3', date: rel(2), title: 'Gym', color: '#10b981' },
  { id: '4', date: rel(5), title: 'Release 🚀', color: '#8b5cf6' },
];

// Simulated API: a couple of events per month, 500ms latency.
async function loadMarks({ start }) {
  await new Promise((r) => setTimeout(r, 500));
  const y = start.getFullYear();
  const m = start.getMonth();
  return [
    { id: `pay-${y}-${m}`, date: new Date(y, m, 25), title: 'Payday', color: '#10b981' },
    { id: `rev-${y}-${m}`, date: new Date(y, m, 10), title: 'Monthly review', color: '#f59e0b' },
  ];
}

export default function App() {
  const [date, setDate] = useState(today);
  const { marks, addMark, updateMark, deleteMark } = useLocalStorageMarks('rhc-example', seed);
  const notes = marks.filter((m) => m.date === toDateKey(date));

  return (
    <main>
      <h1 style={{ margin: 0 }}>react-horizontal-calendar</h1>

      <section className="card">
        <h2>Editable notes (saved to localStorage)</h2>
        <HorizontalCalendar
          selectedDate={date}
          onDateChange={setDate}
          marks={marks}
          editable
          onMarkAdd={addMark}
          onMarkUpdate={updateMark}
          onMarkDelete={deleteMark}
        />
        <p className="muted">
          <b>{formatDate(date, undefined, { dateStyle: 'full' })}</b>:{' '}
          {notes.length ? notes.map((n) => n.title).join(', ') : 'no notes'}. Double-click, right-click, or long-press a day to add one.
        </p>
      </section>

      <section className="card">
        <h2>Async loading · pill theme</h2>
        <HorizontalCalendar theme="pill" size="sm" accentColor="#0ea5e9" loadMarks={loadMarks} markDisplay="bar" />
      </section>

      <section className="card">
        <h2>Week view · minimal theme · Monday start</h2>
        <HorizontalCalendar theme="minimal" visibleDays={7} weekStartsOn={1} scrollStep="week" accentColor="#10b981" />
      </section>
    </main>
  );
}
