import { z } from 'zod';

export const eventIdParamSchema = z.object({
  id: z.string().uuid('Invalid event ID format'),
});

export const createEventSchema = z
  .object({
    eventCode: z.string().trim().min(2, 'Event code must be at least 2 characters').max(50),
    name: z.string().trim().min(2, 'Event name must be at least 2 characters').max(150),
    venue: z.string().trim().min(2, 'Venue must be at least 2 characters').max(150),
    category: z.string().trim().min(2, 'Category must be at least 2 characters').max(60),
    dateTime: z.string().datetime({ message: 'dateTime must be a valid ISO-8601 datetime' }),
    ticketPrice: z.number().min(0, 'Ticket price cannot be negative'),
    seatsAvailable: z.number().int('Seats available must be a whole number').min(0, 'Seats available cannot be negative'),
  })
  .strict();

export const updateEventSchema = z
  .object({
    eventCode: z.string().trim().min(2).max(50).optional(),
    name: z.string().trim().min(2).max(150).optional(),
    venue: z.string().trim().min(2).max(150).optional(),
    category: z.string().trim().min(2).max(60).optional(),
    dateTime: z.string().datetime({ message: 'dateTime must be a valid ISO-8601 datetime' }).optional(),
    ticketPrice: z.number().min(0, 'Ticket price cannot be negative').optional(),
    seatsAvailable: z.number().int('Seats available must be a whole number').min(0).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const searchEventsQuerySchema = paginationQuerySchema
  .extend({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z.string().trim().min(1).optional(),
    startDate: z.string().datetime({ message: 'startDate must be a valid ISO-8601 datetime' }).optional(),
    endDate: z.string().datetime({ message: 'endDate must be a valid ISO-8601 datetime' }).optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
  })
  .refine(
    (q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice,
    { message: 'minPrice cannot be greater than maxPrice', path: ['minPrice'] }
  )
  .refine(
    (q) =>
      q.startDate === undefined ||
      q.endDate === undefined ||
      new Date(q.startDate) <= new Date(q.endDate),
    { message: 'startDate cannot be after endDate', path: ['startDate'] }
  );

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
