import type { NoteDoc } from '../../services/note';

export function noteInitials(name?: string | null): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function formatNoteDate(value?: string | null, includeYear = false): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(
    undefined,
    includeYear
      ? { month: 'short', day: 'numeric', year: 'numeric' }
      : { month: 'short', day: 'numeric' },
  );
}

/** True when the note was saved after it was created (1s tolerance). */
export function isEditedNote(note: Pick<NoteDoc, 'createdAt' | 'updatedAt'>): boolean {
  if (!note.updatedAt) return false;
  const created = new Date(note.createdAt).getTime();
  const updated = new Date(note.updatedAt).getTime();
  if (Number.isNaN(created) || Number.isNaN(updated)) return false;
  return updated - created > 1000;
}
