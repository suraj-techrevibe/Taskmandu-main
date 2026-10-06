import { NotificationPreference, type NotificationPreference as NPref } from './notification-preference.model';
import type { Lean } from '../../types/lean';

export async function getPreferences(userId: string): Promise<Lean<NPref>> {
  const prefs = await NotificationPreference.findOne({ userId }).lean();
  if (prefs) return prefs;

  const created = await NotificationPreference.create({ userId });
  return created.toObject();
}

export interface PreferencesUpdate {
  channels?: { inApp?: boolean; email?: boolean; push?: boolean };
  types?: Partial<Record<'attendance' | 'shift' | 'task' | 'hr' | 'leave', boolean>>;
  soundEnabled?: boolean;
}

export async function updatePreferences(
  userId: string,
  data: PreferencesUpdate,
): Promise<Lean<NPref>> {
  // Dot-notation $set so partial channel/type payloads merge instead of
  // replacing the whole nested object.
  const set: Record<string, unknown> = {};
  if (data.channels) {
    for (const [key, value] of Object.entries(data.channels)) {
      if (value !== undefined) set[`channels.${key}`] = value;
    }
  }
  if (data.types) {
    for (const [key, value] of Object.entries(data.types)) {
      if (value !== undefined) set[`types.${key}`] = value;
    }
  }
  if (data.soundEnabled !== undefined) {
    set.soundEnabled = data.soundEnabled;
  }

  const updated = await NotificationPreference.findOneAndUpdate(
    { userId },
    { $set: set },
    { new: true, upsert: true },
  ).lean();
  return updated;
}
