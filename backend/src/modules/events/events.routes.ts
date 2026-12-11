import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { eventsController } from './events.controller';
import {
  createEventSchema,
  eventIdParamSchema,
  paginationQuerySchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from './events.schema';
import { bookingsController } from '../bookings/bookings.controller';
import { addSeatsSchema, bookTicketsSchema } from '../bookings/bookings.schema';

const eventsRouter = Router();

eventsRouter.use(authenticate);

eventsRouter.get(
  '/search',
  validate({ query: searchEventsQuerySchema }),
  (req, res) => eventsController.search(req, res)
);

eventsRouter.get(
  '/',
  validate({ query: paginationQuerySchema }),
  (req, res) => eventsController.listUpcoming(req, res)
);

eventsRouter.post(
  '/',
  authorize(UserRole.ADMIN),
  validate({ body: createEventSchema }),
  (req, res) => eventsController.create(req, res)
);

eventsRouter.put(
  '/:id',
  authorize(UserRole.ADMIN),
  validate({ params: eventIdParamSchema, body: updateEventSchema }),
  (req, res) => eventsController.update(req, res)
);

eventsRouter.delete(
  '/:id',
  authorize(UserRole.ADMIN),
  validate({ params: eventIdParamSchema }),
  (req, res) => eventsController.remove(req, res)
);

eventsRouter.post(
  '/:id/book',
  validate({ params: eventIdParamSchema, body: bookTicketsSchema }),
  (req, res) => bookingsController.book(req, res)
);

eventsRouter.post(
  '/:id/add-seats',
  authorize(UserRole.ADMIN),
  validate({ params: eventIdParamSchema, body: addSeatsSchema }),
  (req, res) => bookingsController.addSeats(req, res)
);

export { eventsRouter };
