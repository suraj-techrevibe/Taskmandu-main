import crypto from 'node:crypto';
import { McpAccessKey } from './mcp.model';
import { User } from '../auth/auth.model';
import { Role } from '../role/role.model';
import { ApiError } from '../../utils/ApiError';

const KEY_PREFIX = 'tmcp_';
const consumedConfirmationTokens = new Set<string>();

function hashKey(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, canonicalize(item)]));
  }
  return value;
}

export async function createAccessKey(name: string, createdById: string) {
  const rawKey = `${KEY_PREFIX}${crypto.randomBytes(32).toString('base64url')}`;
  const key = await McpAccessKey.create({ name, keyPrefix: rawKey.slice(0, 13), keyHash: hashKey(rawKey), createdById });
  return { id: key._id.toString(), name: key.name, keyPrefix: key.keyPrefix, key: rawKey, createdAt: key.createdAt };
}

export async function listAccessKeys() {
  return McpAccessKey.find().select('-keyHash').sort({ createdAt: -1 }).lean();
}

export async function revokeAccessKey(id: string): Promise<void> {
  const result = await McpAccessKey.findByIdAndUpdate(id, { revokedAt: new Date() });
  if (!result) throw ApiError.notFound('MCP access key not found');
}

export async function authenticateAccessKey(rawKey: string) {
  const key = await McpAccessKey.findOne({ keyHash: hashKey(rawKey), revokedAt: null }).select('+keyHash');
  if (!key) throw ApiError.unauthorized('Invalid or revoked MCP access key');
  const user = await User.findById(key.createdById).select('_id name email role employeeId isActive').lean();
  if (!user || !user.isActive) throw ApiError.forbidden('The MCP key owner is inactive');
  const role = await Role.findOne({ name: user.role }).select('permissions').lean();
  await McpAccessKey.updateOne({ _id: key._id }, { lastUsedAt: new Date() });
  return { keyId: key._id.toString(), user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role, employeeId: user.employeeId ?? null, permissions: role?.permissions ?? [] } };
}

export function createConfirmationToken(keyId: string, action: string, input: unknown, secret: string): string {
  const payload = Buffer.from(JSON.stringify({ keyId, action, input: canonicalize(input), exp: Date.now() + 5 * 60_000 })).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function verifyConfirmationToken(token: string, keyId: string, action: string, input: unknown, secret: string): boolean {
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  if (signature.length !== expected.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { keyId: string; action: string; input: unknown; exp: number };
    return parsed.keyId === keyId && parsed.action === action && parsed.exp > Date.now() && JSON.stringify(parsed.input) === JSON.stringify(canonicalize(input));
  } catch { return false; }
}

export function consumeConfirmationToken(token: string): boolean {
  if (consumedConfirmationTokens.has(token)) return false;
  consumedConfirmationTokens.add(token);
  return true;
}
