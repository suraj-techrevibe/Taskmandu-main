import { Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticate } from '../../middlewares/authenticate';
import { ROLES } from '../../types';
import { ApiError } from '../../utils/ApiError';
import { ApiResponse } from '../../utils/ApiResponse';
import { catchAsync } from '../../utils/catchAsync';
import { createQueueBoardTicket, isQueueBoardReady } from '../../services/queue-board';

const router = Router();

router.use(authenticate);

router.get(
  '/ticket',
  catchAsync(async (req, res) => {
    if (!isQueueBoardReady()) {
      throw ApiError.notFound('Queue board is not available');
    }
    if (req.user?.role !== ROLES.SUPER_ADMIN) {
      throw ApiError.forbidden('Only Super Admins can view the queue dashboard');
    }

    res
      .status(StatusCodes.OK)
      .json(new ApiResponse(StatusCodes.OK, 'Ticket created', { ticket: createQueueBoardTicket(req.user.id) }));
  }),
);

export default router;
