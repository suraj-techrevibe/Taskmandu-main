import { PushSubscription, type PushSubscriptionDoc } from './push-subscription.model';
import type { Lean } from '../../types/lean';
import logger from '../../config/logger';

export interface PushSubscriptionKeys {
  p256dh: string;
  auth: string;
}

export interface PushSubscriptionInput {
  endpoint: string;
  keys: PushSubscriptionKeys;
}

export interface StoredPushSubscription {
  userId: string;
  endpoint: string;
  keys: PushSubscriptionKeys;
}

/**
 * Persist (or refresh) a browser push subscription for a user.
 * The endpoint is globally unique, so re-subscribing the same browser re-binds
 * it to the current user instead of creating a duplicate row.
 */
export async function upsertSubscription(
  userId: string,
  input: PushSubscriptionInput,
  userAgent?: string | null,
): Promise<Lean<PushSubscriptionDoc>> {
  const doc = await PushSubscription.findOneAndUpdate(
    { endpoint: input.endpoint },
    {
      $set: {
        userId,
        endpoint: input.endpoint,
        keys: { p256dh: input.keys.p256dh, auth: input.keys.auth },
        userAgent: userAgent ?? null,
        lastSeenAt: new Date(),
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  ).lean();

  return doc as Lean<PushSubscriptionDoc>;
}

/** Remove a single subscription owned by the given user. */
export async function removeByEndpoint(userId: string, endpoint: string): Promise<number> {
  const result = await PushSubscription.deleteOne({ userId, endpoint });
  return result.deletedCount ?? 0;
}

export async function listByUserIds(userIds: string[]): Promise<StoredPushSubscription[]> {
  if (userIds.length === 0) return [];
  const docs = await PushSubscription.find({ userId: { $in: userIds } })
    .select('userId endpoint keys')
    .lean();
  return docs.map(toStoredSubscription);
}

/** All subscriptions across every user (used for broadcast fan-out). */
export async function listAll(): Promise<StoredPushSubscription[]> {
  const docs = await PushSubscription.find({})
    .select('userId endpoint keys')
    .lean();
  return docs.map(toStoredSubscription);
}

interface SubscriptionLean {
  userId: string;
  endpoint: string;
  keys?: { p256dh?: string; auth?: string } | null;
}

function toStoredSubscription(doc: SubscriptionLean): StoredPushSubscription {
  return {
    userId: doc.userId,
    endpoint: doc.endpoint,
    keys: {
      p256dh: doc.keys?.p256dh ?? '',
      auth: doc.keys?.auth ?? '',
    },
  };
}

/** Number of distinct users with at least one live push subscription. */
export async function countSubscribers(): Promise<number> {
  const ids = await PushSubscription.distinct('userId');
  return ids.length;
}

/** Delete a subscription that the push service reported as gone (404/410). */
export async function deleteStale(userId: string, endpoint: string): Promise<void> {
  try {
    await PushSubscription.deleteOne({ userId, endpoint });
    logger.info({ userId, endpoint: endpoint.slice(0, 60) }, 'Removed stale push subscription');
  } catch (err) {
    logger.warn({ err, userId }, 'Failed to delete stale push subscription');
  }
}
