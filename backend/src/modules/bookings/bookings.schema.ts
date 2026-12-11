import { z } from 'zod';

export const bookingIdParamSchema = z.object({
  id: z.string().uuid('Invalid booking ID format'),
});

export const bookTicketsSchema = z
  .object({
    tickets: z
      .number()
      .int('Ticket count must be a whole number')
      .min(1, 'Must book at least 1 ticket')
      .max(1000, 'Cannot book more than 1000 tickets in a single request'),
  })
  .strict();

export const addSeatsSchema = z
  .object({
    seats: z
      .number()
      .int('Seats must be a whole number')
      .min(1, 'Must add at least 1 seat')
      .max(100000, 'Cannot add more than 100000 seats at once'),
  })
  .strict();

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
