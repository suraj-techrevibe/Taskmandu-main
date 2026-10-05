import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/requirePermission';
import { validate } from '../../middlewares/validate';
import * as controller from './mcp.controller';
import * as validation from './mcp.validation';
import { authenticateMcp } from './mcp.middleware';
import { handleMcpMessage } from './mcp.protocol';

const router = Router();
router.use('/access-keys', authenticate, requirePermission('mcp:manage'));
router.get('/access-keys', controller.listKeys);
router.post('/access-keys', validate(validation.createAccessKeySchema), controller.createKey);
router.delete('/access-keys/:id', validate(validation.revokeAccessKeySchema), controller.revokeKey);
router.post('/', authenticateMcp, handleMcpMessage);
router.get('/', (_req, res) => res.json({ name: 'Taskmandu MCP', version: '1.0.0', transport: 'json-rpc-http' }));

export default router;
