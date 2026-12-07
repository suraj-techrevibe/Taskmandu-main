export interface EmojiEntry {
  emoji: string;
  keywords: string;
}

export interface EmojiCategory {
  id: string;
  label: string;
  icon: string;
  items: EmojiEntry[];
}

export const QUICK_REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'] as const;

const RECENT_STORAGE_KEY = 'taskmandu_chat_recent_emojis_v1';
const MAX_RECENT_EMOJIS = 12;

export const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: 'smileys',
    label: 'Smileys',
    icon: '😀',
    items: [
      { emoji: '😀', keywords: 'grinning happy smile' },
      { emoji: '😃', keywords: 'happy smile joyful' },
      { emoji: '😄', keywords: 'laughing smile eyes' },
      { emoji: '😁', keywords: 'beam teeth grin' },
      { emoji: '😆', keywords: 'laugh haha xd' },
      { emoji: '😅', keywords: 'sweat relief laugh' },
      { emoji: '🤣', keywords: 'rofl laughing tears' },
      { emoji: '😂', keywords: 'joy lol tears laugh' },
      { emoji: '🙂', keywords: 'slightly smiling polite' },
      { emoji: '😉', keywords: 'wink flirt' },
      { emoji: '😊', keywords: 'blush warm smile' },
      { emoji: '😇', keywords: 'angel halo innocent' },
      { emoji: '🥰', keywords: 'hearts love adore' },
      { emoji: '😍', keywords: 'heart eyes love' },
      { emoji: '🤩', keywords: 'star struck excited' },
      { emoji: '😘', keywords: 'kiss heart' },
      { emoji: '😋', keywords: 'yum delicious tongue' },
      { emoji: '😜', keywords: 'wink tongue playful' },
      { emoji: '🤪', keywords: 'zany crazy silly' },
      { emoji: '🤗', keywords: 'hug warm hands' },
      { emoji: '🤭', keywords: 'oops giggle hand' },
      { emoji: '🤫', keywords: 'shush quiet secret' },
      { emoji: '🤔', keywords: 'thinking hmm consider' },
      { emoji: '🫡', keywords: 'salute respect yes sir' },
      { emoji: '🤨', keywords: 'raised eyebrow skeptical' },
      { emoji: '😐', keywords: 'neutral poker face' },
      { emoji: '😑', keywords: 'expressionless meh' },
      { emoji: '😏', keywords: 'smirk confident' },
      { emoji: '😒', keywords: 'unamused annoyed' },
      { emoji: '🙄', keywords: 'eye roll whatever' },
      { emoji: '😬', keywords: 'grimace awkward eek' },
      { emoji: '😌', keywords: 'relieved calm peaceful' },
      { emoji: '😔', keywords: 'pensive sad down' },
      { emoji: '😴', keywords: 'sleeping tired zzz' },
      { emoji: '🤒', keywords: 'sick fever thermometer' },
      { emoji: '🤕', keywords: 'hurt bandage injured' },
      { emoji: '🤯', keywords: 'mind blown exploding' },
      { emoji: '🥳', keywords: 'party celebrate birthday' },
      { emoji: '😎', keywords: 'cool sunglasses awesome' },
      { emoji: '🤓', keywords: 'nerd geek glasses' },
      { emoji: '🧐', keywords: 'monocle inspect investigate' },
      { emoji: '😕', keywords: 'confused unsure' },
      { emoji: '😟', keywords: 'worried concern' },
      { emoji: '😮', keywords: 'wow surprised open mouth' },
      { emoji: '😲', keywords: 'astonished shocked' },
      { emoji: '😳', keywords: 'flushed embarrassed' },
      { emoji: '🥺', keywords: 'pleading puppy eyes' },
      { emoji: '😢', keywords: 'cry sad tear' },
      { emoji: '😭', keywords: 'sob crying loud' },
      { emoji: '😤', keywords: 'frustrated huff determined' },
      { emoji: '😠', keywords: 'angry mad' },
      { emoji: '🫠', keywords: 'melting hot awkward' },
    ],
  },
  {
    id: 'gestures',
    label: 'Gestures',
    icon: '👍',
    items: [
      { emoji: '👍', keywords: 'thumbs up yes approve ok good' },
      { emoji: '👎', keywords: 'thumbs down no dislike' },
      { emoji: '👏', keywords: 'clap applause bravo congrats' },
      { emoji: '🙌', keywords: 'raising hands hooray celebrate' },
      { emoji: '🙏', keywords: 'please thanks namaste pray' },
      { emoji: '🤝', keywords: 'handshake deal agree' },
      { emoji: '👌', keywords: 'ok perfect spot on' },
      { emoji: '✌️', keywords: 'peace victory two' },
      { emoji: '🤞', keywords: 'crossed fingers luck hope' },
      { emoji: '🫶', keywords: 'heart hands love care' },
      { emoji: '💪', keywords: 'muscle strong power flex' },
      { emoji: '👋', keywords: 'wave hello hi bye' },
      { emoji: '🤙', keywords: 'call me shaka chill' },
      { emoji: '👆', keywords: 'point up above' },
      { emoji: '👇', keywords: 'point down below' },
      { emoji: '👉', keywords: 'point right this' },
      { emoji: '👈', keywords: 'point left' },
      { emoji: '🙋', keywords: 'raise hand question me' },
      { emoji: '🤷', keywords: 'shrug idk dunno' },
      { emoji: '🤦', keywords: 'facepalm duh' },
      { emoji: '👀', keywords: 'eyes looking watching check' },
      { emoji: '🧠', keywords: 'brain smart idea think' },
    ],
  },
  {
    id: 'work',
    label: 'Work & Events',
    icon: '🚀',
    items: [
      { emoji: '🚀', keywords: 'rocket launch ship fast' },
      { emoji: '🎉', keywords: 'tada party celebrate launch' },
      { emoji: '🎊', keywords: 'confetti celebration' },
      { emoji: '🏆', keywords: 'trophy win winner award' },
      { emoji: '🥇', keywords: 'first gold medal' },
      { emoji: '🎯', keywords: 'target goal bullseye focus' },
      { emoji: '💡', keywords: 'idea lightbulb tip' },
      { emoji: '🔥', keywords: 'fire lit awesome hot' },
      { emoji: '⭐', keywords: 'star favorite highlight' },
      { emoji: '🌟', keywords: 'glowing star shine' },
      { emoji: '✨', keywords: 'sparkles magic polish' },
      { emoji: '⚡', keywords: 'zap lightning fast energy' },
      { emoji: '📌', keywords: 'pin important notice' },
      { emoji: '📍', keywords: 'location pin place' },
      { emoji: '📅', keywords: 'calendar date schedule' },
      { emoji: '⏰', keywords: 'alarm clock time deadline' },
      { emoji: '⏳', keywords: 'hourglass waiting pending' },
      { emoji: '📝', keywords: 'memo note write draft' },
      { emoji: '📋', keywords: 'clipboard checklist task' },
      { emoji: '📊', keywords: 'chart stats report metrics' },
      { emoji: '📈', keywords: 'growth up trending chart' },
      { emoji: '💻', keywords: 'laptop computer dev code' },
      { emoji: '🎨', keywords: 'palette design art creative' },
      { emoji: '🛠️', keywords: 'tools fix build engineering' },
      { emoji: '🐛', keywords: 'bug issue debug' },
      { emoji: '☕', keywords: 'coffee break morning' },
      { emoji: '🍵', keywords: 'tea break calm' },
      { emoji: '🍕', keywords: 'pizza lunch team' },
    ],
  },
  {
    id: 'symbols',
    label: 'Symbols',
    icon: '✅',
    items: [
      { emoji: '✅', keywords: 'check done approved complete yes' },
      { emoji: '❌', keywords: 'cross no cancel error wrong' },
      { emoji: '⚠️', keywords: 'warning alert caution' },
      { emoji: '❗', keywords: 'exclamation urgent important' },
      { emoji: '❓', keywords: 'question help ask' },
      { emoji: '💯', keywords: '100 hundred perfect agree' },
      { emoji: '❤️', keywords: 'red heart love thanks' },
      { emoji: '🧡', keywords: 'orange heart' },
      { emoji: '💛', keywords: 'yellow heart' },
      { emoji: '💚', keywords: 'green heart' },
      { emoji: '💙', keywords: 'blue heart' },
      { emoji: '💜', keywords: 'purple heart' },
      { emoji: '🖤', keywords: 'black heart' },
      { emoji: '🤍', keywords: 'white heart' },
      { emoji: '💬', keywords: 'speech bubble chat comment' },
      { emoji: '🔔', keywords: 'bell notification alert' },
      { emoji: '🔒', keywords: 'lock private secure' },
      { emoji: '🔓', keywords: 'unlock open' },
      { emoji: '🔗', keywords: 'link url share' },
      { emoji: '📎', keywords: 'paperclip attach file' },
      { emoji: '➕', keywords: 'plus add more' },
      { emoji: '➡️', keywords: 'arrow right next' },
    ],
  },
];

export function getRecentEmojis(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_STORAGE_KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function recordRecentEmoji(emoji: string): string[] {
  const next = [emoji, ...getRecentEmojis().filter((item) => item !== emoji)].slice(
    0,
    MAX_RECENT_EMOJIS,
  );
  try {
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

/**
 * Extract plain readable text from Quill HTML strings for channel previews,
 * reply quotes, and clean inline editing.
 */
export function stripChatHtml(htmlOrText: string): string {
  return htmlOrText
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
