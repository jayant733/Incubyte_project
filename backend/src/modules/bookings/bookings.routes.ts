import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { paginationQuerySchema } from '../events/events.schema';
import { bookingsController } from './bookings.controller';
import { bookingIdParamSchema } from './bookings.schema';

const bookingsRouter = Router();

bookingsRouter.use(authenticate);

bookingsRouter.get(
  '/me',
  validate({ query: paginationQuerySchema }),
  (req, res) => bookingsController.getMyBookings(req, res)
);

bookingsRouter.post(
  '/:id/cancel',
  validate({ params: bookingIdParamSchema }),
  (req, res) => bookingsController.cancel(req, res)
);

export { bookingsRouter };
