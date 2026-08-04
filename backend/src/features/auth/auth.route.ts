import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/requirePermission';
import { authRateLimiter } from '../../middlewares/rate-limiter';
import { validate } from '../../middlewares/validate';
import * as authController from './auth.controller';
import * as authValidation from './auth.validation';

const router = Router();

router.post('/register', authRateLimiter, validate(authValidation.registerSchema), authController.register);
router.post('/login', authRateLimiter, validate(authValidation.loginSchema), authController.login);
router.post('/refresh', validate(authValidation.refreshTokenSchema), authController.refresh);
router.post('/logout', validate(authValidation.logoutSchema), authController.logout);

router.get('/me', authenticate, authController.me);
router.post(
  '/change-password',
  authenticate,
  validate(authValidation.changePasswordSchema),
  authController.changePassword,
);

router.get('/users', authenticate, requirePermission('users:view'), validate(authValidation.getUsersSchema), authController.getUsers);
router.patch(
  '/users/:id',
  authenticate,
  requirePermission('users:update'),
  validate(authValidation.updateUserSchema),
  authController.patchUser,
);

export default router;
