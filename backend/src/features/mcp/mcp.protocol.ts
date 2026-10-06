import type { Request, Response } from 'express';
import { env } from '../../config/env';
import * as taskService from '../task/task.service';
import * as mcpService from './mcp.service';

type RpcRequest = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };
const confirmationText = 'Confirmation required. Review the proposed task details below. To continue, call the same tool again with the exact confirmationToken and set confirmed=true. No task has been created yet.';

function result(id: RpcRequest['id'], value: unknown) { return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }], structuredContent: value } }; }
function error(id: RpcRequest['id'], message: string, code = -32000) { return { jsonrpc: '2.0', id, error: { code, message } }; }

function tools() {
  const taskProperties = { title: { type: 'string' }, description: { type: 'string' }, assignedToId: { type: 'array', items: { type: 'string' } }, dueDate: { type: 'string', description: 'YYYY-MM-DD' }, priority: { type: 'string', enum: ['Low', 'Medium', 'High', 'Urgent'] }, estimatedHours: { type: 'number' }, tags: { type: 'array', items: { type: 'string' } }, status: { type: 'string' }, parentTaskId: { type: 'string' }, confirmed: { type: 'boolean' }, confirmationToken: { type: 'string' } };
  return [{ name: 'list_tasks', description: 'List Taskmandu tasks. Read-only.', inputSchema: { type: 'object', properties: { search: { type: 'string' }, status: { type: 'string' }, priority: { type: 'string' }, limit: { type: 'number' } } } }, { name: 'create_task', description: 'Create a task. Always requires a confirmation round trip before writing.', inputSchema: { type: 'object', required: ['title', 'description', 'assignedToId', 'dueDate'], properties: taskProperties } }, { name: 'create_subtask', description: 'Create a child task under parentTaskId. Always requires a confirmation round trip before writing.', inputSchema: { type: 'object', required: ['parentTaskId', 'title', 'description', 'assignedToId', 'dueDate'], properties: taskProperties } }];
}

export async function handleMcpMessage(req: Request, res: Response): Promise<void> {
  const message = req.body as RpcRequest;
  if (!message?.method) { res.status(400).json(error(message?.id ?? null, 'method is required', -32600)); return; }
  if (message.method === 'initialize') { res.json(result(message.id, { protocolVersion: '2025-03-26', serverInfo: { name: 'Taskmandu MCP', version: '1.0.0' }, capabilities: { tools: {} } })); return; }
  if (message.method === 'notifications/initialized') { res.status(202).end(); return; }
  if (message.method === 'tools/list') { res.json(result(message.id, { tools: tools() })); return; }
  if (message.method !== 'tools/call') { res.json(error(message.id, `Unsupported method: ${message.method}`, -32601)); return; }

  const params = message.params ?? {};
  const name = String(params.name ?? '');
  const args = (params.arguments ?? {}) as Record<string, unknown>;
  const user = req.user!;
  if (name === 'list_tasks') {
    if (!user.permissions.includes('tasks:view')) { res.json(error(message.id, 'The MCP key owner lacks tasks:view')); return; }
    const list = await taskService.listTasks({ page: 1, limit: Math.min(Number(args.limit) || 20, 100), sortBy: 'createdAt', sortOrder: -1, search: args.search as string, status: args.status as string, priority: args.priority as string });
    res.json(result(message.id, { tasks: list.items, totalItems: list.totalItems })); return;
  }
  if (name !== 'create_task' && name !== 'create_subtask') { res.json(error(message.id, `Unknown tool: ${name}`, -32601)); return; }
  if (!user.permissions.includes('tasks:create')) { res.json(error(message.id, 'The MCP key owner lacks tasks:create')); return; }
  const input = { ...args };
  delete input.confirmed; delete input.confirmationToken;
  if (name === 'create_subtask' && !input.parentTaskId) { res.json(error(message.id, 'parentTaskId is required for create_subtask', -32602)); return; }
  const keyId = String(res.locals.mcpKeyId);
  const token = typeof args.confirmationToken === 'string' ? args.confirmationToken : '';
  if (args.confirmed !== true || !mcpService.verifyConfirmationToken(token, keyId, name, input, env.MCP_CONFIRMATION_SECRET) || !mcpService.consumeConfirmationToken(token)) {
    const confirmationToken = mcpService.createConfirmationToken(keyId, name, input, env.MCP_CONFIRMATION_SECRET);
    res.json(result(message.id, { confirmationRequired: true, message: confirmationText, confirmationToken, proposedTask: input })); return;
  }
  const task = await taskService.createTask(input, { id: user.id, name: user.name });
  res.json(result(message.id, { confirmationRequired: false, message: name === 'create_subtask' ? 'Subtask created' : 'Task created', task }));
}
