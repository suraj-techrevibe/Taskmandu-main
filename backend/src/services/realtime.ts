import type { Server } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import logger from '../config/logger';
import type { AccessTokenPayload } from '../middlewares/authenticate';
import type { ChatMessage } from '../features/chat/chat.model';

interface BroadcastGroup {
  _id?: unknown;
  id?: string;
  memberIds?: string[];
}

const clientsByUser = new Map<string, Set<WebSocket>>();

let wss: WebSocketServer | null = null;

function registerSocket(userId: string, ws: WebSocket): void {
  if (!clientsByUser.has(userId)) {
    clientsByUser.set(userId, new Set());
  }
  clientsByUser.get(userId)!.add(ws);

  ws.on('close', () => {
    const sockets = clientsByUser.get(userId);
    if (!sockets) return;
    sockets.delete(ws);
    if (sockets.size === 0) {
      clientsByUser.delete(userId);
    }
  });
  ws.on('error', () => {
    // Ignore socket-level errors (e.g. aborted connections)
  });
}

export function attachRealtimeServer(server: Server): void {
  wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const token = url.searchParams.get('token');
    if (!token) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    let payload: AccessTokenPayload;
    try {
      payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
    } catch {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    const realtimeServer = wss as WebSocketServer;
    realtimeServer.handleUpgrade(req, socket, head, (ws) => {
      realtimeServer.emit('connection', ws, req, payload.sub);
    });
  });

  wss.on('connection', (ws: WebSocket, _req: unknown, userId: string) => {
    registerSocket(userId, ws);
    logger.debug({ userId }, 'realtime client connected');
  });

  wss.on('error', (err) => {
    logger.error({ err }, 'realtime websocket server error');
  });
}

function sendToUser(userId: string, event: string, data: unknown): void {
  const sockets = clientsByUser.get(userId);
  if (!sockets || sockets.size === 0) return;
  const frame = JSON.stringify({ event, data });
  for (const ws of sockets) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(frame);
    }
  }
}

function broadcastToGroup(group: BroadcastGroup, event: string, data: unknown): void {
  const memberIds = group.memberIds ?? [];

  if (memberIds.includes('all')) {
    for (const userId of clientsByUser.keys()) {
      sendToUser(userId, event, data);
    }
    return;
  }

  for (const memberId of memberIds) {
    sendToUser(memberId, event, data);
  }
}

/**
 * Broadcast a newly created chat message to every connected member of the group.
 * Public groups (memberIds includes 'all') reach every connected user.
 */
export function broadcastNewMessage(group: BroadcastGroup, message: ChatMessage): void {
  broadcastToGroup(group, 'message:new', {
    groupId: group._id?.toString() ?? group.id,
    message,
  });
}

/**
 * Broadcast updated message reactions to every connected member of the group.
 */
export function broadcastMessageReaction(
  group: BroadcastGroup,
  messageId: string,
  reactions: unknown,
): void {
  broadcastToGroup(group, 'message:reaction', {
    groupId: group._id?.toString() ?? group.id,
    messageId,
    reactions,
  });
}

/**
 * Broadcast an edited message event to all connected users in the group.
 */
export function broadcastEditedMessage(groupId: string, message: ChatMessage): void {
  const event = 'message:edited';
  const data = { groupId, message };

  for (const userId of clientsByUser.keys()) {
    sendToUser(userId, event, data);
  }
}

/**
 * Broadcast a deleted message event to all connected users in the group.
 */
export function broadcastDeletedMessage(groupId: string, messageId: string): void {
  const event = 'message:deleted';
  const data = { groupId, messageId };

  for (const userId of clientsByUser.keys()) {
    sendToUser(userId, event, data);
  }
}

/**
 * Push a newly created notification to its recipient in real time.
 * A null/empty recipientId is a broadcast — it reaches every connected client.
 */
export function broadcastNotification(
  recipientId: string | null | undefined,
  notification: unknown,
): void {
  const event = 'notification:new';
  const data = { notification };

  if (!recipientId) {
    for (const userId of clientsByUser.keys()) {
      sendToUser(userId, event, data);
    }
    return;
  }

  sendToUser(recipientId, event, data);
}

/**
 * Notify a single user that one of their notifications was read.
 */
export function broadcastNotificationRead(userId: string, notificationId: string): void {
  sendToUser(userId, 'notification:read', { notificationId });
}

/**
 * Notify a single user that their notification list was cleared.
 */
export function broadcastNotificationCleared(userId: string): void {
  sendToUser(userId, 'notification:cleared', {});
}