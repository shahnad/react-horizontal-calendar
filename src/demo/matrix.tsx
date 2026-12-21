// Dev-only visual check: every theme x color scheme, using the COMPILED dist/style.css
// (what a non-Tailwind consumer gets). Not part of the package or the demo build.
import { createRoot } from 'react-dom/client';
import { useEffect, useRef } from 'react';
import '../../dist/style.css';
import { HorizontalCalendar, type CalendarTheme, type HorizontalCalendarHandle } from '../lib';

const marks = [
  { id: 'a', date: '2026-12-21', title: 'Stand-up', color: '#0ea5e9' },
  { id: 'b', date: '2026-12-23', title: 'Dentist', color: '#ef4444' },
  { id: 'c', date: '2026-12-23', title: 'Gym', color: '#10b981' },
  { id: 'd', date: '2026-12-24', title: 'Party' },
];
const themes: CalendarTheme[] = ['default', 'minimal', 'pill', 'card'];

function Cell({ theme, dark, editor }: { theme: CalendarTheme; dark: boolean; editor?: boolean }) {
  const ref = useRef<HorizontalCalendarHandle>(null);
  useEffect(() => {
    if (editor) setTimeout(() => ref.current?.openEditor('2026-12-23'), 300);
  }, [editor]);
  return (
    <div
      className={dark ? 'dark' : undefined}
      style={{ background: dark ? '#09090b' : '#ffffff', padding: 12, paddingBottom: editor ? 330 : 12 }}
    >
      <div style={{ color: dark ? '#a1a1aa' : '#52525b', fontSize: 12, marginBottom: 4 }}>
        {theme} / {dark ? 'dark' : 'light'}
      </div>
      <HorizontalCalendar
        ref={ref}
        theme={theme}
        today="2026-12-21"
        defaultSelectedDate="2026-12-22"
        disabledDates={['2026-12-25']}
        marks={marks}
        editable={editor}
        dayWidth={52}
        fadeEdges={false}
      />
    </div>
  );
}

function Matrix() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0 }}>
      {themes.map((t) => [<Cell key={t + 'l'} theme={t} dark={false} />, <Cell key={t + 'd'} theme={t} dark />])}
      <Cell theme="default" dark={false} editor />
      <Cell theme="default" dark editor />
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Matrix />);
