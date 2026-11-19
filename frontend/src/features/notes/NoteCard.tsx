import React from 'react';
import { Calendar, Pencil, Pin, Trash2 } from 'lucide-react';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import { Card } from '@/src/components/ui/card';
import { cn } from '@/src/lib/utils';
import type { NoteDoc } from '../../services/note';
import { formatNoteDate } from './noteFormat';
import { resolveNoteTone } from './noteTone';

interface NoteCardProps {
  note: NoteDoc;
  canManage: boolean;
  onOpen: (note: NoteDoc) => void;
  onEdit: (note: NoteDoc) => void;
  onTogglePin: (note: NoteDoc, event: React.MouseEvent) => void;
  onDelete: (note: NoteDoc, event: React.MouseEvent) => void;
}

export default function NoteCard({
  note,
  canManage,
  onOpen,
  onEdit,
  onTogglePin,
  onDelete,
}: NoteCardProps) {
  const tone = resolveNoteTone(note.color);

  return (
    <Card
      role="button"
      tabIndex={0}
      aria-label={`Open note: ${note.title}`}
      onClick={() => onOpen(note)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpen(note);
        }
      }}
      className="group relative flex h-[272px] cursor-pointer flex-col overflow-hidden rounded-[16px] border-slate-100 bg-white p-0 py-0 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-20px_rgba(15,23,42,0.28)] transition-all hover:-translate-y-0.5 hover:border-slate-200 hover:shadow-[0_2px_4px_rgba(15,23,42,0.05),0_18px_40px_-22px_rgba(15,23,42,0.32)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
    >
      <div className="flex min-h-0 flex-1 flex-col px-6 pb-5 pt-6">
        <div className="relative">
          <h4 className="line-clamp-2 pr-12 text-[15px] font-semibold leading-snug text-slate-900">
            {note.title}
          </h4>

          {note.isPinned && (
            <span
              className="absolute right-0 top-0 flex h-8 w-8 items-center justify-center rounded-full border border-amber-100 bg-amber-50 text-amber-500"
              title="Pinned"
              aria-label="Pinned note"
            >
              <Pin className="h-3.5 w-3.5 fill-amber-500" />
            </span>
          )}

          {canManage && (
            <div className="pointer-events-none absolute right-0 top-0 flex items-center gap-0.5 rounded-full border border-slate-200 bg-white p-0.5 opacity-0 shadow-sm transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={(event) => {
                  event.stopPropagation();
                  onEdit(note);
                }}
                className="h-7 w-7 rounded-full text-slate-400 hover:bg-slate-100 hover:text-teal-800 [&_svg]:size-3.5"
                title="Edit note"
                aria-label={`Edit note: ${note.title}`}
              >
                <Pencil />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={(event) => onTogglePin(note, event)}
                className={cn(
                  'h-7 w-7 rounded-full hover:bg-slate-100 [&_svg]:size-3.5',
                  note.isPinned ? 'text-teal-700' : 'text-slate-400 hover:text-slate-600',
                )}
                title={note.isPinned ? 'Unpin note' : 'Pin note'}
                aria-label={`${note.isPinned ? 'Unpin' : 'Pin'} note: ${note.title}`}
              >
                <Pin className={note.isPinned ? 'fill-teal-700' : undefined} />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={(event) => onDelete(note, event)}
                className="h-7 w-7 rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-600 [&_svg]:size-3.5"
                title="Delete note"
                aria-label={`Delete note: ${note.title}`}
              >
                <Trash2 />
              </Button>
            </div>
          )}
        </div>

        <p className="mt-2.5 line-clamp-5 whitespace-pre-line break-words text-[13px] leading-[1.7] text-slate-500">
          {note.content || 'No content yet.'}
        </p>

        <div className="mt-auto pt-4">
          <Badge
            className={cn(
              'rounded-md border-0 px-2 py-0.5 text-[10.5px] font-semibold tracking-wide',
              tone.tag,
            )}
          >
            {note.category}
          </Badge>
          <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <Calendar className="h-3 w-3 text-slate-300" />
            {formatNoteDate(note.createdAt)}
          </p>
        </div>
      </div>
    </Card>
  );
}
