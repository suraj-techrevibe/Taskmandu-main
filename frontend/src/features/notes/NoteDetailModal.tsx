import { useEffect } from 'react';
import { Calendar, Pencil, Pin, Trash2, X } from 'lucide-react';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import { cn } from '@/src/lib/utils';
import type { NoteDoc } from '../../services/note';
import { formatNoteDate, isEditedNote, noteInitials } from './noteFormat';
import { resolveNoteTone } from './noteTone';

interface NoteDetailModalProps {
  note: NoteDoc;
  canManage: boolean;
  onClose: () => void;
  onEdit: (note: NoteDoc) => void;
  onDelete: (note: NoteDoc) => void;
  onTogglePin: (note: NoteDoc) => void;
}

export default function NoteDetailModal({
  note,
  canManage,
  onClose,
  onEdit,
  onDelete,
  onTogglePin,
}: NoteDetailModalProps) {
  const tone = resolveNoteTone(note.color);
  const edited = isEditedNote(note);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex animate-fadeIn items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="note-detail-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-[18px] border border-slate-100 bg-white text-left shadow-2xl"
      >
        {/* Header */}
        <div className="shrink-0 space-y-3 px-6 pb-5 pt-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                className={cn(
                  'rounded-md border-0 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider',
                  tone.tag,
                )}
              >
                {note.category}
              </Badge>
              {note.isPinned && (
                <Badge className="rounded-md border-0 bg-amber-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                  <Pin className="h-3 w-3 fill-amber-500" />
                  Pinned
                </Badge>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-8 w-8 shrink-0 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Close note detail"
            >
              <X />
            </Button>
          </div>

          <h3 id="note-detail-title" className="text-lg font-semibold leading-snug text-slate-900">
            {note.title}
          </h3>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[8px] font-bold text-slate-600">
                {noteInitials(note.author)}
              </span>
              {note.author || 'Unknown'}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3 text-slate-300" />
              {formatNoteDate(note.createdAt, true)}
            </span>
            {edited && <span>Edited {formatNoteDate(note.updatedAt)}</span>}
          </div>
        </div>

        {/* Full content */}
        <div className="min-h-0 flex-1 overflow-y-auto border-t border-slate-100 px-6 py-6">
          <p className="whitespace-pre-line break-words text-[13.5px] leading-[1.8] text-slate-600">
            {note.content || 'No content yet.'}
          </p>
        </div>

        {/* Actions */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-6 py-4">
          {canManage ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => onDelete(note)}
              className="h-9 gap-1.5 rounded-[10px] border-rose-200 text-[12px] text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          ) : (
            <span />
          )}

          <div className="flex flex-wrap items-center gap-2">
            {canManage && (
              <Button
                type="button"
                variant="outline"
                onClick={() => onTogglePin(note)}
                className={cn(
                  'h-9 gap-1.5 rounded-[10px] text-[12px]',
                  note.isPinned
                    ? 'border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-50'
                    : 'border-slate-200 text-slate-600',
                )}
              >
                <Pin className={cn('h-3.5 w-3.5', note.isPinned && 'fill-teal-700')} />
                {note.isPinned ? 'Unpin' : 'Pin'}
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              className="h-9 rounded-[10px] text-[12px] text-slate-600"
            >
              Close
            </Button>
            {canManage && (
              <Button
                type="button"
                onClick={() => onEdit(note)}
                className="h-9 gap-1.5 rounded-[10px] bg-teal-800 text-[12px] hover:bg-teal-700"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
