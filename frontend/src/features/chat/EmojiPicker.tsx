import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/src/components/ui/popover';
import {
  EMOJI_CATEGORIES,
  getRecentEmojis,
  recordRecentEmoji,
  type EmojiEntry,
} from './emojiCatalog';

interface EmojiPickerProps {
  trigger: React.ReactNode;
  onSelect: (emoji: string) => void;
  align?: 'start' | 'center' | 'end';
  side?: 'top' | 'bottom';
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export default function EmojiPicker({
  trigger,
  onSelect,
  align = 'start',
  side = 'top',
  open,
  onOpenChange,
}: EmojiPickerProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>(EMOJI_CATEGORIES[0].id);
  const [recentEmojis, setRecentEmojis] = useState<string[]>(() => getRecentEmojis());

  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;

  const setOpen = (nextOpen: boolean) => {
    if (!isControlled) setInternalOpen(nextOpen);
    onOpenChange?.(nextOpen);
    if (nextOpen) {
      setRecentEmojis(getRecentEmojis());
    } else {
      setSearch('');
    }
  };

  const handlePick = (emoji: string) => {
    setRecentEmojis(recordRecentEmoji(emoji));
    onSelect(emoji);
    setOpen(false);
  };

  const searchResults = useMemo<EmojiEntry[]>(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    const matches: EmojiEntry[] = [];
    for (const cat of EMOJI_CATEGORIES) {
      for (const entry of cat.items) {
        if (entry.keywords.includes(q) || entry.emoji === q) {
          matches.push(entry);
        }
      }
    }
    return matches;
  }, [search]);

  const currentCategory =
    EMOJI_CATEGORIES.find((cat) => cat.id === activeCategory) ?? EMOJI_CATEGORIES[0];

  return (
    <Popover open={isOpen} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align={align}
        side={side}
        sideOffset={8}
        onOpenAutoFocus={(event) => event.preventDefault()}
        className="w-[304px] overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 shadow-xl"
      >
        {/* Search Header */}
        <div className="border-b border-slate-100 p-2.5">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search emoji (e.g. fire, rocket, laugh)..."
              className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-7 text-xs font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:bg-white"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                aria-label="Clear emoji search"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {!search.trim() && (
            <div className="mt-2 flex items-center gap-1">
              {EMOJI_CATEGORIES.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setActiveCategory(category.id)}
                  title={category.label}
                  className={`flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-semibold transition ${
                    activeCategory === category.id
                      ? 'bg-teal-50 text-teal-800 ring-1 ring-teal-200'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                  }`}
                >
                  <span className="text-sm leading-none">{category.icon}</span>
                  <span className="hidden text-[10px] sm:inline">{category.label.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Emoji Grid */}
        <div className="max-h-56 overflow-y-auto p-2.5">
          {search.trim() ? (
            searchResults.length > 0 ? (
              <div>
                <p className="mb-1.5 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Matching Emojis ({searchResults.length})
                </p>
                <div className="grid grid-cols-8 gap-1">
                  {searchResults.map((entry) => (
                    <button
                      key={entry.emoji}
                      type="button"
                      onClick={() => handlePick(entry.emoji)}
                      title={entry.keywords}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-lg transition hover:scale-110 hover:bg-teal-50"
                    >
                      {entry.emoji}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-xs font-medium text-slate-400">
                No emoji found for &ldquo;{search.trim()}&rdquo;
              </div>
            )
          ) : (
            <div className="space-y-3">
              {recentEmojis.length > 0 && (
                <div>
                  <p className="mb-1 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Recently Used
                  </p>
                  <div className="grid grid-cols-8 gap-1">
                    {recentEmojis.map((emoji) => (
                      <button
                        key={`recent-${emoji}`}
                        type="button"
                        onClick={() => handlePick(emoji)}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-lg transition hover:scale-110 hover:bg-teal-50"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="mb-1 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {currentCategory.label}
                </p>
                <div className="grid grid-cols-8 gap-1">
                  {currentCategory.items.map((entry) => (
                    <button
                      key={entry.emoji}
                      type="button"
                      onClick={() => handlePick(entry.emoji)}
                      title={entry.keywords}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-lg transition hover:scale-110 hover:bg-teal-50"
                    >
                      {entry.emoji}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
