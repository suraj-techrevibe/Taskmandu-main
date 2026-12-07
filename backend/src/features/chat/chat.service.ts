import type { FilterQuery } from 'mongoose';
import { ChatGroup, ChatMessage, type ChatGroup as GroupDoc, type ChatMessage as MessageDoc } from './chat.model';
import { ChatRead } from './chat-read.model';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, type PaginatedResult } from '../../types/pagination';
import type { Lean } from '../../types/lean';
import {
  broadcastNewMessage,
  broadcastEditedMessage,
  broadcastDeletedMessage,
  broadcastMessageReaction,
} from '../../services/realtime';

function toPlainPreview(htmlOrText: string): string {
  const stripped = htmlOrText
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return stripped.length > 200 ? `${stripped.slice(0, 197)}...` : stripped;
}

export interface ListGroupsOptions {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 1 | -1;
  category?: string;
}

export async function listGroups(
  options: ListGroupsOptions,
): Promise<PaginatedResult<Lean<ChatGroup>>> {
  const filter: FilterQuery<GroupDoc> = {};
  if (options.category) {
    filter.category = options.category;
  }

  const [items, totalItems] = await Promise.all([
    ChatGroup.find(filter)
      .sort({ [options.sortBy]: options.sortOrder })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean(),
    ChatGroup.countDocuments(filter),
  ]);

  return {
    items,
    totalItems,
    totalPages: Math.ceil(totalItems / options.limit),
    currentPage: options.page,
    limit: options.limit,
  };
}

export async function getGroupById(id: string): Promise<Lean<ChatGroup>> {
  const group = await ChatGroup.findById(id).lean();
  if (!group) {
    throw ApiError.notFound('Chat group not found');
  }
  return group;
}

export async function createGroup(
  data: Record<string, unknown>,
  actor: { id: string; name: string },
): Promise<Lean<ChatGroup>> {
  const group = await ChatGroup.create({
    ...data,
    createdBy: data.createdBy ?? actor.name,
    createdById: actor.id,
  });
  return group.toObject();
}

export async function updateGroup(
  id: string,
  data: Record<string, unknown>,
): Promise<Lean<ChatGroup>> {
  const group = await ChatGroup.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  }).lean();

  if (!group) {
    throw ApiError.notFound('Chat group not found');
  }
  return group;
}

export async function deleteGroup(id: string): Promise<void> {
  const result = await ChatGroup.findByIdAndDelete(id);
  if (!result) {
    throw ApiError.notFound('Chat group not found');
  }
  await ChatMessage.deleteMany({ groupId: id });
}

export async function joinGroup(id: string, userId: string): Promise<Lean<ChatGroup>> {
  const group = await ChatGroup.findById(id);
  if (!group) {
    throw ApiError.notFound('Chat group not found');
  }
  if (!group.memberIds.includes(userId)) {
    group.memberIds.push(userId);
    await group.save();
  }
  return group.toObject();
}

export async function leaveGroup(id: string, userId: string): Promise<Lean<ChatGroup>> {
  const group = await ChatGroup.findById(id);
  if (!group) {
    throw ApiError.notFound('Chat group not found');
  }
  group.memberIds = group.memberIds.filter((memberId) => memberId !== userId);
  await group.save();
  return group.toObject();
}

export interface ListMessagesOptions {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 1 | -1;
  before?: string;
  after?: string;
}

export async function listMessages(
  groupId: string,
  options: ListMessagesOptions,
): Promise<PaginatedResult<Lean<ChatMessage>>> {
  const filter: FilterQuery<MessageDoc> = { groupId };

  if (options.before || options.after) {
    filter.createdAt = {};
    if (options.before) filter.createdAt.$lt = new Date(options.before);
    if (options.after) filter.createdAt.$gt = new Date(options.after);
  }

  const [items, totalItems] = await Promise.all([
    ChatMessage.find(filter)
      .sort({ [options.sortBy]: options.sortOrder })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean(),
    ChatMessage.countDocuments(filter),
  ]);

  return {
    items,
    totalItems,
    totalPages: Math.ceil(totalItems / options.limit),
    currentPage: options.page,
    limit: options.limit,
  };
}

export async function getUnreadCounts(userId: string): Promise<Record<string, number>> {
  const groups = await ChatGroup.find({ $or: [{ memberIds: userId }, { memberIds: 'all' }] }).select('_id').lean();
  const reads = await ChatRead.find({ userId }).lean();
  const readByGroup = new Map(reads.map((read) => [String(read.groupId), read.lastReadAt]));
  const entries = await Promise.all(groups.map(async (group) => {
    const groupId = String(group._id);
    const lastReadAt = readByGroup.get(groupId);
    const count = await ChatMessage.countDocuments({
      groupId: group._id,
      senderId: { $ne: userId },
      ...(lastReadAt ? { createdAt: { $gt: lastReadAt } } : {}),
    });
    return [groupId, count] as const;
  }));
  return Object.fromEntries(entries.filter(([, count]) => count > 0));
}

export async function markGroupRead(groupId: string, userId: string): Promise<void> {
  const group = await ChatGroup.findOne({ _id: groupId, $or: [{ memberIds: userId }, { memberIds: 'all' }] }).select('_id').lean();
  if (!group) throw ApiError.notFound('Chat group not found');
  await ChatRead.findOneAndUpdate(
    { groupId, userId },
    { $set: { lastReadAt: new Date() } },
    { upsert: true, setDefaultsOnInsert: true },
  );
}

export async function sendMessage(
  groupId: string,
  data: { text: string; isNotice?: boolean; replyToMessageId?: string },
  actor: { id: string; name: string; role: string },
): Promise<Lean<ChatMessage>> {
  const group = await ChatGroup.findById(groupId);
  if (!group) {
    throw ApiError.notFound('Chat group not found');
  }

  const isAdmin = actor.role === 'Super Admin' || actor.role === 'HR' || actor.role === 'Manager' || actor.role === 'Team Lead';
  if (group.isLocked && !isAdmin) {
    throw ApiError.forbidden('This group is locked. Only administrators can post messages.');
  }

  let replyTo: { messageId: string; senderId: string; senderName: string; textPreview: string } | null = null;
  if (data.replyToMessageId) {
    const target = await ChatMessage.findOne({ _id: data.replyToMessageId, groupId }).lean();
    if (target) {
      replyTo = {
        messageId: String(target._id),
        senderId: target.senderId ?? '',
        senderName: target.senderName,
        textPreview: toPlainPreview(target.text) || '(message)',
      };
    }
  }

  const message = await ChatMessage.create({
    groupId,
    senderId: actor.id,
    senderName: actor.name,
    senderRole: actor.role,
    text: data.text,
    replyTo,
    isNotice: data.isNotice && isAdmin,
  });

  const savedMessage = message.toObject();
  broadcastNewMessage(group, savedMessage);

  return savedMessage;
}

export async function editMessage(
  id: string,
  text: string,
  actor: { id: string; role: string },
): Promise<Lean<ChatMessage>> {
  const message = await ChatMessage.findById(id);
  if (!message) {
    throw ApiError.notFound('Message not found');
  }

  const isAdmin = actor.role === 'Super Admin' || actor.role === 'HR' || actor.role === 'Manager' || actor.role === 'Team Lead';
  if (message.senderId !== actor.id && !isAdmin) {
    throw ApiError.forbidden('You can only edit your own messages');
  }

  message.text = text;
  message.isEdited = true;
  message.editedAt = new Date();
  await message.save();

  const edited = message.toObject();
  broadcastEditedMessage(message.groupId.toString(), edited);

  return edited;
}

export async function deleteMessage(
  id: string,
  actor: { id: string; role: string },
): Promise<{ groupId: string }> {
  const message = await ChatMessage.findById(id);
  if (!message) {
    throw ApiError.notFound('Message not found');
  }

  const isAdmin = actor.role === 'Super Admin' || actor.role === 'HR' || actor.role === 'Manager' || actor.role === 'Team Lead';
  if (message.senderId !== actor.id && !isAdmin) {
    throw ApiError.forbidden('You can only delete your own messages');
  }

  const groupId = message.groupId.toString();
  await ChatMessage.findByIdAndDelete(id);
  broadcastDeletedMessage(groupId, id);

  return { groupId };
}

export async function toggleReaction(
  messageId: string,
  emoji: string,
  actor: { id: string; name: string },
): Promise<Lean<ChatMessage>> {
  const message = await ChatMessage.findById(messageId);
  if (!message) {
    throw ApiError.notFound('Message not found');
  }

  const group = await ChatGroup.findById(message.groupId).lean();
  if (!group) {
    throw ApiError.notFound('Chat group not found');
  }

  if (!group.memberIds.includes('all') && !group.memberIds.includes(actor.id)) {
    throw ApiError.forbidden('You do not have access to react in this channel');
  }

  const cleanEmoji = emoji.trim();
  const existingIdx = message.reactions.findIndex((r) => r.emoji === cleanEmoji);

  if (existingIdx >= 0) {
    const entry = message.reactions[existingIdx];
    const hasReacted = entry.users.some((u) => u.userId === actor.id);
    if (hasReacted) {
      const remaining = entry.users
        .filter((u) => u.userId !== actor.id)
        .map((u) => ({ userId: u.userId, name: u.name }));
      if (remaining.length === 0) {
        message.reactions.splice(existingIdx, 1);
      } else {
        entry.users.splice(0, entry.users.length, ...remaining);
      }
    } else {
      entry.users.push({ userId: actor.id, name: actor.name });
    }
  } else {
    message.reactions.push({
      emoji: cleanEmoji,
      users: [{ userId: actor.id, name: actor.name }],
    });
  }

  await message.save();
  const updated = message.toObject();
  broadcastMessageReaction(group, messageId, updated.reactions);

  return updated;
}

export function buildListOptions(query: Record<string, unknown>): ListGroupsOptions {
  const pagination = parsePagination(query as Record<string, string>);
  return {
    ...pagination,
    category: query.category as string | undefined,
  };
}

export function buildMessageListOptions(query: Record<string, unknown>): ListMessagesOptions {
  const pagination = parsePagination(query as Record<string, string>);
  return {
    ...pagination,
    before: query.before as string | undefined,
    after: query.after as string | undefined,
  };
}
