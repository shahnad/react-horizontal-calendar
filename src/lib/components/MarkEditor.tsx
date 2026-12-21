import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import type { CalendarMark, CalendarMarkInput } from '../types';
import { cn } from '../utils/cn';
import { formatDate } from '../utils/date';
import { CloseIcon, PencilIcon, TrashIcon } from './icons';

interface MarkEditorProps {
  date: Date;
  marks: CalendarMark[];
  colors: string[];
  locale?: string;
  onAdd: (mark: CalendarMarkInput) => void;
  onUpdate: (mark: CalendarMark) => void;
  onDelete: (mark: CalendarMark) => void;
  onClose: () => void;
}

const inputClass =
  'w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-(--hc-a) focus:ring-2 focus:ring-(--hc-a-soft) dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100';
const iconButton =
  'flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-(--hc-a) dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100';

export function MarkEditor({ date, marks, colors, locale, onAdd, onUpdate, onDelete, onClose }: MarkEditorProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const formId = useId();
  const [editing, setEditing] = useState<CalendarMark | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(colors[0] ?? '');

  useEffect(() => {
    titleRef.current?.focus();
  }, [editing]);

  // Close on outside pointer-down. pointerdown (not mousedown) so a long-press
  // that opened the editor doesn't immediately close it via compat mouse events.
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [onClose]);

  const reset = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setColor(colors[0] ?? '');
  };

  const startEdit = (mark: CalendarMark) => {
    setEditing(mark);
    setTitle(mark.title);
    setDescription(mark.description ?? '');
    setColor(mark.color ?? colors[0] ?? '');
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    const fields = { title: trimmed, description: description.trim() || undefined, color: color || undefined };
    if (editing) onUpdate({ ...editing, ...fields });
    else onAdd({ date, ...fields });
    reset();
  };

  return (
    <div
      ref={rootRef}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          if (editing) reset();
          else onClose();
        }
      }}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="m-0 text-sm font-semibold">
          {formatDate(date, locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
        <button type="button" className={iconButton} onClick={onClose} aria-label="Close">
          <CloseIcon />
        </button>
      </div>

      {marks.length > 0 && (
        <ul className="m-0 mb-3 flex max-h-40 list-none flex-col gap-1 overflow-y-auto p-0">
          {marks.map((mark) => (
            <li
              key={mark.id}
              className={cn(
                'flex items-start gap-2 rounded-lg px-2 py-1.5',
                editing?.id === mark.id ? 'bg-(--hc-a-soft)' : 'bg-zinc-50 dark:bg-zinc-800/60',
              )}
            >
              <span
                className="mt-1.5 block size-2 shrink-0 rounded-full"
                style={{ background: mark.color ?? 'var(--hc-a-text)' }}
              />
              <div className="min-w-0 flex-1">
                <p className="m-0 truncate text-sm font-medium">{mark.title}</p>
                {mark.description && (
                  <p className="m-0 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">{mark.description}</p>
                )}
              </div>
              <button type="button" className={iconButton} onClick={() => startEdit(mark)} aria-label={`Edit ${mark.title}`}>
                <PencilIcon />
              </button>
              <button
                type="button"
                className={cn(iconButton, 'hover:text-red-600 dark:hover:text-red-400')}
                onClick={() => {
                  if (editing?.id === mark.id) reset();
                  onDelete(mark);
                }}
                aria-label={`Delete ${mark.title}`}
              >
                <TrashIcon />
              </button>
            </li>
          ))}
        </ul>
      )}

      <form id={formId} onSubmit={submit} className="flex flex-col gap-2">
        <input
          ref={titleRef}
          className={inputClass}
          placeholder={editing ? 'Edit title' : 'Add a note…'}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="Title"
          maxLength={120}
        />
        <textarea
          className={cn(inputClass, 'min-h-14 resize-y')}
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          aria-label="Description"
          rows={2}
        />
        {colors.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Color">
            {colors.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={color === c}
                aria-label={c}
                onClick={() => setColor(c)}
                className={cn(
                  'size-5 cursor-pointer rounded-full border-0 p-0 ring-offset-2 ring-offset-white transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-(--hc-a) dark:ring-offset-zinc-900',
                  color === c && 'ring-2 ring-zinc-900 dark:ring-zinc-100',
                )}
                style={{ background: c }}
              />
            ))}
          </div>
        )}
        <div className="mt-1 flex justify-end gap-2">
          {editing && (
            <button
              type="button"
              onClick={reset}
              className="cursor-pointer rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={!title.trim()}
            className="cursor-pointer rounded-lg border-0 bg-(--hc-a) px-3 py-1.5 text-xs font-semibold text-(--hc-a-fg) shadow-sm hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--hc-a) disabled:cursor-not-allowed disabled:opacity-50"
          >
            {editing ? 'Save' : 'Add note'}
          </button>
        </div>
      </form>
    </div>
  );
}
