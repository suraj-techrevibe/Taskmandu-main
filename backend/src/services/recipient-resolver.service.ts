import type { FilterQuery } from 'mongoose';
import { Employee } from '../features/employee/employee.model';
import { User } from '../features/auth/auth.model';
import logger from '../config/logger';

export interface ResolvedRecipient {
  userId: string;
  email: string;
  name: string;
}

function normalizeUser(user: {
  _id: unknown;
  email?: string | null;
  name?: string;
  isActive?: boolean;
  isDeleted?: boolean;
}): ResolvedRecipient | null {
  if (!user.email) return null;
  if (user.isActive === false || user.isDeleted === true) return null;
  return {
    userId: String(user._id),
    email: user.email.trim().toLowerCase(),
    name: user.name ?? '',
  };
}

/**
 * Resolve a single id that may be either an Employee `_id` (task assignees,
 * leave records) or a User `_id` (self-requests fallback) into a User account.
 *
 * Lookup order mirrors the existing convention in project.service:
 * Employee email → User, then `User.employeeId` (stores the Employee `_id`),
 * then a direct `User.findById`.
 */
export async function resolveRecipientById(id: string): Promise<ResolvedRecipient | null> {
  try {
    const employee = await Employee.findById(id).select('firstName lastName email').lean();
    if (employee) {
      const clauses: FilterQuery<{ email: string; employeeId: string }>[] = [{ employeeId: id }];
      if (employee.email) {
        clauses.push({ email: employee.email.trim().toLowerCase() });
      }
      const user = await User.findOne({ $or: clauses })
        .select('_id email name isActive isDeleted')
        .lean();
      const resolved = user ? normalizeUser(user) : null;
      if (resolved) return resolved;
      return null;
    }

    const user = await User.findById(id).select('_id email name isActive isDeleted').lean();
    return user ? normalizeUser(user) : null;
  } catch (err) {
    logger.warn({ err, id }, 'Failed to resolve notification recipient');
    return null;
  }
}

/**
 * Resolve a list of ids (Employee `_id`s or User `_id`s) to active User
 * accounts, de-duplicated and with inactive/deleted users filtered out.
 */
export async function resolveUsersByEmployeeIds(ids: unknown): Promise<ResolvedRecipient[]> {
  const list = Array.isArray(ids) ? ids : ids ? [ids] : [];
  const seen = new Set<string>();
  const results: ResolvedRecipient[] = [];

  for (const raw of list) {
    if (!raw || typeof raw !== 'string') continue;
    if (seen.has(raw)) continue;
    seen.add(raw);

    const resolved = await resolveRecipientById(raw);
    if (resolved && !results.some((r) => r.userId === resolved.userId)) {
      results.push(resolved);
    }
  }

  return results;
}

/**
 * All active users holding one of the given role names (e.g. HR, Super Admin).
 */
export async function getUsersByRoles(roles: string[]): Promise<ResolvedRecipient[]> {
  try {
    const users = await User.find({
      role: { $in: roles },
      isActive: { $ne: false },
      isDeleted: { $ne: true },
    })
      .select('_id email name')
      .lean();

    return users
      .map(normalizeUser)
      .filter((r): r is ResolvedRecipient => r !== null);
  } catch (err) {
    logger.warn({ err, roles }, 'Failed to resolve users by role');
    return [];
  }
}

/**
 * Every active (non-deleted) user — used as the audience for a broadcast.
 */
export async function getAllActiveUsers(): Promise<ResolvedRecipient[]> {
  try {
    const users = await User.find({
      isActive: { $ne: false },
      isDeleted: { $ne: true },
    })
      .select('_id email name')
      .lean();

    return users
      .map(normalizeUser)
      .filter((r): r is ResolvedRecipient => r !== null);
  } catch (err) {
    logger.warn({ err }, 'Failed to resolve all active users');
    return [];
  }
}
