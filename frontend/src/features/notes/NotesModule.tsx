import React, { useEffect, useState } from 'react';
import {
  Check,
  Edit3,
  FileText,
  Pin,
  Plus,
  Search,
  SearchX,
  X,
} from 'lucide-react';
import { Role } from '../../types';
import * as noteApi from '../../services/note';
import { listNotePage } from '../../services/note';
import { useServerList } from '../../hooks/useServerList';
import Pager from '../../components/list/Pager';
import { toast } from '../../services/toast';
import { confirmDialog } from '../../services/confirm';
import type { NoteDoc } from '../../services/note';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { Textarea } from '@/src/components/ui/textarea';
import { cn } from '@/src/lib/utils';
import NoteCard from './NoteCard';
import NoteDetailModal from './NoteDetailModal';
import { NOTE_TONES, categoryTone, resolveNoteTone } from './noteTone';

type Note = NoteDoc;

const NOTE_CATEGORIES = [
  'Shift Handover',
  'Company Policies',
  'Personal Reminders',
  'Technical Docs',
] as const;

const CATEGORY_FILTERS: readonly string[] = ['All', ...NOTE_CATEGORIES];

const GRID_CLASS =
  'grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4';

const FIELD_LABEL_CLASS =
  'text-[10px] font-bold uppercase tracking-wider text-slate-400';

interface NotesModuleProps {
  currentRole: Role;
  currentUserName?: string;
  currentUserId?: string;
}

function SectionPill({
  label,
  count,
  icon,
}: {
  label: string;
  count?: number;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex justify-center">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/80 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
        {icon}
        {label}
        {typeof count === 'number' && <span className="text-slate-400">({count})</span>}
      </span>
    </div>
  );
}

function NoteSkeletonGrid() {
  return (
    <div className={GRID_CLASS}>
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="h-[272px] animate-pulse rounded-[16px] border border-slate-100 bg-slate-100/70"
        />
      ))}
    </div>
  );
}

export default function NotesModule({ currentRole, currentUserId }: NotesModuleProps) {
  const canManageNote = (note: Note) =>
    ['Super Admin', 'HR', 'Manager', 'Team Lead'].includes(currentRole) || note.authorId === currentUserId;

  // Server-driven note grid (search, category, pinned, pagination)
  const notesData = useServerList({
    fetcher: ({ page, limit, sortBy, sortOrder, filters }) =>
      listNotePage({
        page,
        limit,
        sortBy,
        sortOrder,
        search: filters.search || undefined,
        category: filters.category || undefined,
        pinned: filters.pinned || undefined,
      }),
    defaultLimit: 9,
    defaultSortBy: 'createdAt',
    defaultSortOrder: 'desc',
  });

  const notes = notesData.items;

  // Note Form States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [viewingNote, setViewingNote] = useState<Note | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteCategory, setNoteCategory] = useState<string>('Personal Reminders');
  const [noteToneValue, setNoteToneValue] = useState<string>(NOTE_TONES[0].value);
  const [noteIsPinned, setNoteIsPinned] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Debounce the search box so the list only refetches once the user pauses.
  useEffect(() => {
    const applied = notesData.filters.search ?? '';
    if (searchTerm.trim() === applied) return;
    const timer = setTimeout(() => notesData.setFilter('search', searchTerm.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchTerm, notesData.filters.search, notesData.setFilter]);

  const handleOpenNewForm = () => {
    setEditingNote(null);
    setNoteTitle('');
    setNoteContent('');
    setNoteCategory('Personal Reminders');
    setNoteToneValue(NOTE_TONES[0].value);
    setNoteIsPinned(false);
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (note: Note) => {
    setEditingNote(note);
    setNoteTitle(note.title);
    setNoteContent(note.content);
    setNoteCategory(note.category);
    setNoteToneValue(resolveNoteTone(note.color).value);
    setNoteIsPinned(note.isPinned);
    setViewingNote(null);
    setIsFormOpen(true);
  };

  const handleSaveNote = (event: React.FormEvent) => {
    event.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;

    const payload = {
      title: noteTitle,
      content: noteContent,
      category: noteCategory,
      color: noteToneValue,
      isPinned: noteIsPinned,
    };

    const request = editingNote
      ? noteApi.updateNote(editingNote.id, payload)
      : noteApi.createNote(payload);

    request
      .then(() => {
        notesData.refresh();
        toast.success(editingNote ? 'Note updated' : 'Note created');
      })
      .catch(() => {});

    setIsFormOpen(false);
  };

  const togglePin = (note: Note) => {
    const nextPinned = !note.isPinned;
    noteApi
      .updateNote(note.id, { isPinned: nextPinned })
      .then(() => {
        notesData.refresh();
        setViewingNote((prev) =>
          prev && prev.id === note.id ? { ...prev, isPinned: nextPinned } : prev,
        );
        toast.success(nextPinned ? 'Note pinned' : 'Note unpinned');
      })
      .catch(() => {});
  };

  const handleTogglePin = (note: Note, event: React.MouseEvent) => {
    event.stopPropagation();
    togglePin(note);
  };

  const handleDeleteNote = async (note: Note, event?: React.MouseEvent): Promise<void> => {
    event?.stopPropagation();

    const confirmed = await confirmDialog({
      title: 'Delete this note?',
      description: `"${note.title}" will be permanently deleted. This action cannot be undone.`,
      confirmLabel: 'Delete note',
      tone: 'danger',
    });
    if (!confirmed) return;

    await noteApi
      .deleteNote(note.id)
      .then(() => {
        notesData.refresh();
        setViewingNote((prev) => (prev && prev.id === note.id ? null : prev));
        toast.success('Note deleted');
      })
      .catch(() => {});
  };

  const hasActiveFilters = Boolean(
    searchTerm.trim() || notesData.filters.category || notesData.filters.pinned === 'true',
  );

  const pinnedNotes = notes.filter((note) => note.isPinned);
  const otherNotes = notes.filter((note) => !note.isPinned);
  const showPinnedSection = notesData.filters.pinned !== 'true' && pinnedNotes.length > 0;
  const showOtherSection = showPinnedSection && otherNotes.length > 0;

  const renderNote = (note: Note) => (
    <NoteCard
      key={note.id}
      note={note}
      canManage={canManageNote(note)}
      onOpen={(target) => setViewingNote(target)}
      onEdit={handleOpenEditForm}
      onTogglePin={handleTogglePin}
      onDelete={(target, event) => {
        void handleDeleteNote(target, event);
      }}
    />
  );

  return (
    <div className="animate-fadeIn space-y-5 text-slate-800">
      {/* Page header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-black tracking-tight text-slate-900">
            Notes
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {notesData.pagination.totalItems} total
            </span>
          </h2>
          <p className="mt-0.5 text-xs font-semibold text-slate-400">
            Document shift processes, policies and technical docs.
          </p>
        </div>

        <Button
          type="button"
          onClick={handleOpenNewForm}
          className="h-10 shrink-0 gap-1.5 rounded-[12px] bg-teal-800 px-4 text-[12px] font-semibold text-white shadow-md shadow-teal-900/10 hover:bg-teal-700 focus-visible:ring-teal-700"
        >
          <Plus className="h-4 w-4" />
          <span>New note</span>
        </Button>
      </div>

      {/* Toolbar: search, sort, pinned toggle, category chips */}
      <div className="space-y-3 rounded-[16px] border border-slate-100 bg-white p-3.5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="text"
              placeholder="Search notes…"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              aria-label="Search notes"
              className="h-10 rounded-[12px] border-slate-200 bg-slate-50/60 pl-10 pr-9 text-[13px] font-medium text-slate-700 focus-visible:border-teal-700 focus-visible:ring-teal-700"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  notesData.setFilter('search', '');
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Select
              value={`${notesData.sortBy}:${notesData.sortOrder}`}
              onValueChange={(value) => {
                const [sortBy, sortOrder] = value.split(':');
                notesData.setSort(sortBy, sortOrder as 'asc' | 'desc');
              }}
            >
              <SelectTrigger
                aria-label="Sort notes"
                className="h-10 w-[140px] rounded-[12px] border-slate-200 text-[13px] font-medium text-slate-600 focus:ring-teal-700 focus:border-teal-700"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="createdAt:desc">Newest</SelectItem>
                <SelectItem value="createdAt:asc">Oldest</SelectItem>
                <SelectItem value="title:asc">Title A–Z</SelectItem>
                <SelectItem value="title:desc">Title Z–A</SelectItem>
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant="outline"
              onClick={() =>
                notesData.setFilter('pinned', notesData.filters.pinned === 'true' ? '' : 'true')
              }
              aria-pressed={notesData.filters.pinned === 'true'}
              className={cn(
                'h-10 gap-1.5 rounded-[12px] px-3.5 text-[13px] font-medium',
                notesData.filters.pinned === 'true'
                  ? 'border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-50 hover:text-teal-800'
                  : 'border-slate-200 text-slate-600',
              )}
            >
              <Pin
                className={cn(
                  'h-3.5 w-3.5',
                  notesData.filters.pinned === 'true' && 'fill-teal-700',
                )}
              />
              Pinned
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {CATEGORY_FILTERS.map((category) => {
            const active =
              (category === 'All' && !notesData.filters.category) ||
              notesData.filters.category === category;
            const tone = category === 'All' ? null : categoryTone(category);
            return (
              <button
                key={category}
                type="button"
                onClick={() => notesData.setFilter('category', category === 'All' ? '' : category)}
                aria-pressed={active}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition',
                  active
                    ? 'border-teal-800 bg-teal-800 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900',
                )}
              >
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    active ? 'bg-white/80' : tone?.dot ?? 'bg-slate-300',
                  )}
                />
                {category}
              </button>
            );
          })}
        </div>
      </div>

      {/* Notes grid */}
      {notesData.loading && notes.length === 0 ? (
        <NoteSkeletonGrid />
      ) : notes.length > 0 ? (
        <div
          className={`space-y-6 transition-opacity ${
            notesData.loading ? 'pointer-events-none opacity-60' : 'opacity-100'
          }`}
        >
          {showPinnedSection ? (
            <>
              <section className="space-y-3">
                <SectionPill
                  label="Pinned"
                  count={pinnedNotes.length}
                  icon={<Pin className="h-3 w-3 text-amber-500" />}
                />
                <div className={GRID_CLASS}>{pinnedNotes.map(renderNote)}</div>
              </section>
              {showOtherSection && (
                <section className="space-y-3">
                  <SectionPill label="All notes" count={notesData.pagination.totalItems} />
                  <div className={GRID_CLASS}>{otherNotes.map(renderNote)}</div>
                </section>
              )}
            </>
          ) : (
            <div className={GRID_CLASS}>{notes.map(renderNote)}</div>
          )}
        </div>
      ) : hasActiveFilters ? (
        <div className="mx-auto flex max-w-lg flex-col items-center justify-center rounded-[16px] border border-slate-100 bg-white p-16 text-center shadow-xs">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-50 text-slate-400">
            <SearchX className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">No notes match your filters</h3>
          <p className="mt-1 text-xs font-medium leading-relaxed text-slate-400">
            Try a different search term or clear the active filters to see all notes.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setSearchTerm('');
              notesData.reset();
            }}
            className="mt-5 h-9 rounded-[10px] border-slate-200 text-[12px] text-slate-600"
          >
            Clear filters
          </Button>
        </div>
      ) : (
        <div className="mx-auto flex max-w-lg flex-col items-center justify-center rounded-[16px] border border-slate-100 bg-white p-16 text-center shadow-xs">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-50 text-slate-400">
            <FileText className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">No notes found</h3>
          <p className="mt-1 text-xs font-medium leading-relaxed text-slate-400">
            Create your first workplace note to document shift processes, logs, policies, or
            technical tasks.
          </p>
          <Button
            type="button"
            onClick={handleOpenNewForm}
            className="mt-5 h-9 gap-1.5 rounded-[10px] bg-teal-800 text-[12px] text-white hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            <span>Create a note</span>
          </Button>
        </div>
      )}

      <Pager pagination={notesData.pagination} page={notesData.page} onPageChange={notesData.setPage} />

      {/* Read-only note detail */}
      {viewingNote && (
        <NoteDetailModal
          note={viewingNote}
          canManage={canManageNote(viewingNote)}
          onClose={() => setViewingNote(null)}
          onEdit={handleOpenEditForm}
          onDelete={(note) => {
            void handleDeleteNote(note);
          }}
          onTogglePin={togglePin}
        />
      )}

      {/* Create / edit note */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="animate-fadeIn w-full max-w-md overflow-hidden rounded-[18px] border border-slate-100 bg-white text-left shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Edit3 className="h-4 w-4 text-teal-800" />
                <span>{editingNote ? 'Edit note' : 'New note'}</span>
              </h3>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setIsFormOpen(false)}
                className="h-8 w-8 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Close note editor"
              >
                <X />
              </Button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveNote} className="space-y-4 px-6 py-5">
              {/* Title */}
              <div className="space-y-1.5">
                <Label htmlFor="note-title-input" className={FIELD_LABEL_CLASS}>
                  Title
                </Label>
                <Input
                  id="note-title-input"
                  type="text"
                  required
                  maxLength={200}
                  placeholder="e.g. Server Migration Steps"
                  value={noteTitle}
                  onChange={(event) => setNoteTitle(event.target.value)}
                  className="h-10 rounded-[12px] border-slate-200 bg-slate-50/60 text-[13px] font-medium text-slate-700 focus-visible:border-teal-700 focus-visible:ring-teal-700"
                />
              </div>

              {/* Category & Pin */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="note-category-select" className={FIELD_LABEL_CLASS}>
                    Category
                  </Label>
                  <Select value={noteCategory} onValueChange={setNoteCategory}>
                    <SelectTrigger
                      id="note-category-select"
                      className="h-10 rounded-[12px] border-slate-200 text-[13px] font-medium text-slate-700 focus:border-teal-700 focus:ring-teal-700"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {NOTE_CATEGORIES.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className={FIELD_LABEL_CLASS}>Pin to top</Label>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setNoteIsPinned(!noteIsPinned)}
                    className={cn(
                      'h-10 w-full gap-1.5 rounded-[12px] text-[13px] font-medium',
                      noteIsPinned
                        ? 'border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-50 hover:text-teal-800'
                        : 'border-slate-200 bg-slate-50/60 text-slate-500',
                    )}
                  >
                    <Pin className={cn('h-3.5 w-3.5', noteIsPinned && 'fill-teal-700')} />
                    <span>{noteIsPinned ? 'Pinned' : 'Unpinned'}</span>
                  </Button>
                </div>
              </div>

              {/* Color Picker */}
              <div className="space-y-1.5">
                <Label className={FIELD_LABEL_CLASS}>Accent color</Label>
                <div className="flex items-center gap-2">
                  {NOTE_TONES.map((tone) => (
                    <button
                      key={tone.value}
                      type="button"
                      onClick={() => setNoteToneValue(tone.value)}
                      className={cn(
                        'flex h-7 w-7 items-center justify-center rounded-full border transition',
                        tone.swatch,
                        noteToneValue === tone.value
                          ? 'border-white ring-2 ring-teal-700'
                          : 'border-transparent',
                      )}
                      title={tone.name}
                      aria-label={`${tone.name} note color`}
                      aria-pressed={noteToneValue === tone.value}
                    >
                      {noteToneValue === tone.value && (
                        <Check className="h-3.5 w-3.5 text-white" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Content text */}
              <div className="space-y-1.5">
                <Label htmlFor="note-content-input" className={FIELD_LABEL_CLASS}>
                  Content
                </Label>
                <Textarea
                  id="note-content-input"
                  required
                  rows={5}
                  maxLength={10000}
                  placeholder="Type the details of your note..."
                  value={noteContent}
                  onChange={(event) => setNoteContent(event.target.value)}
                  className="min-h-[110px] rounded-[12px] border-slate-200 bg-slate-50/60 text-[13px] leading-relaxed text-slate-700 focus-visible:border-teal-700 focus-visible:ring-teal-700"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsFormOpen(false)}
                  className="h-9 rounded-[10px] border-slate-200 text-[12px] text-slate-600"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="h-9 rounded-[10px] bg-teal-800 text-[12px] text-white hover:bg-teal-700"
                >
                  Save note
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
