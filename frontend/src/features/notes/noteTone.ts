export type NoteToneName = 'teal' | 'indigo' | 'violet' | 'amber' | 'rose' | 'sky';

export interface NoteTone {
  name: string;
  /** Value persisted on the note (new notes store the tone name). */
  value: NoteToneName;
  /** Solid color used for the picker swatch. */
  swatch: string;
  /** Solid color used for small category dots. */
  dot: string;
  /** Soft pastel pill used for category badges. */
  tag: string;
}

const TONES: Record<NoteToneName, NoteTone> = {
  teal: {
    name: 'Teal',
    value: 'teal',
    swatch: 'bg-teal-400',
    dot: 'bg-teal-500',
    tag: 'bg-teal-50 text-teal-700',
  },
  indigo: {
    name: 'Indigo',
    value: 'indigo',
    swatch: 'bg-indigo-400',
    dot: 'bg-indigo-500',
    tag: 'bg-indigo-100 text-indigo-700',
  },
  violet: {
    name: 'Violet',
    value: 'violet',
    swatch: 'bg-violet-400',
    dot: 'bg-violet-500',
    tag: 'bg-violet-50 text-violet-700',
  },
  amber: {
    name: 'Amber',
    value: 'amber',
    swatch: 'bg-amber-400',
    dot: 'bg-amber-500',
    tag: 'bg-amber-50 text-amber-700',
  },
  rose: {
    name: 'Rose',
    value: 'rose',
    swatch: 'bg-rose-400',
    dot: 'bg-rose-500',
    tag: 'bg-rose-50 text-rose-700',
  },
  sky: {
    name: 'Sky',
    value: 'sky',
    swatch: 'bg-sky-400',
    dot: 'bg-sky-500',
    tag: 'bg-sky-50 text-sky-700',
  },
};

export const NOTE_TONES: NoteTone[] = Object.values(TONES);

const TONE_NAMES = Object.keys(TONES) as NoteToneName[];

const CATEGORY_TONES: Record<string, NoteToneName> = {
  'Shift Handover': 'teal',
  'Company Policies': 'indigo',
  'Personal Reminders': 'violet',
  'Technical Docs': 'amber',
};

/** Fixed tone used for a category's filter dot (independent of note color). */
export function categoryTone(category: string): NoteTone {
  return TONES[CATEGORY_TONES[category] ?? 'teal'];
}

/**
 * Resolves the tone for a note.
 *
 * New notes persist the tone name (`"teal"`). Notes created before the redesign
 * persist a full Tailwind class string (e.g. `bg-teal-50 border-teal-200 …`), so
 * the color family is read out of that string to keep old notes working without
 * a data migration.
 */
export function resolveNoteTone(color?: string | null): NoteTone {
  const raw = (color ?? '').trim().toLowerCase();
  if (!raw) return TONES.teal;
  if (TONE_NAMES.includes(raw as NoteToneName)) return TONES[raw as NoteToneName];

  const family = TONE_NAMES.find((tone) => raw.includes(`${tone}-`));
  return family ? TONES[family] : TONES.teal;
}
