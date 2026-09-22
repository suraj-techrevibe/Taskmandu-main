import { NotificationPreference, type NotificationPreference as NPref } from './notification-preference.model';
import type { Lean } from '../../types/lean';

export async function getPreferences(userId: string): Promise<Lean<NPref>> {
  const prefs = await NotificationPreference.findOne({ userId }).lean();
  if (prefs) return prefs;

  const created = await NotificationPreference.create({ userId });
  return created.toObject();
}

export async function updatePreferences(
  userId: string,
  data: Partial<Pick<NPref, 'channels' | 'types' | 'soundEnabled'>>,
): Promise<Lean<NPref>> {
  const updated = await NotificationPreference.findOneAndUpdate(
    { userId },
    { $set: data },
    { new: true, upsert: true },
  ).lean();
  return updated;
}
