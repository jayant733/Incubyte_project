import { Request, Response } from 'express';
import { UnauthorizedError } from '../../errors/AppError';
import { PaginationQuery } from '../events/events.schema';
import { AddSeatsInput, BookTicketsInput } from './bookings.schema';
import { bookingsService } from './bookings.service';

export class BookingsController {
  async book(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    const { id: eventId } = res.locals.validatedParams as { id: string };
    const { tickets } = req.body as BookTicketsInput;

    const booking = await bookingsService.bookTickets(req.user.id, eventId, tickets);
    res.status(201).json({
      success: true,
      data: booking,
    });
  }

  async addSeats(req: Request, res: Response): Promise<void> {
    const { id: eventId } = res.locals.validatedParams as { id: string };
    const { seats } = req.body as AddSeatsInput;

    const event = await bookingsService.addSeats(eventId, seats);
    res.status(200).json({
      success: true,
      data: event,
    });
  }

  async getMyBookings(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    const query = res.locals.validatedQuery as PaginationQuery;
    const result = await bookingsService.getMyBookings(req.user.id, query);
    res.status(200).json({
      success: true,
      data: result,
    });
  }

  async cancel(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    const { id: bookingId } = res.locals.validatedParams as { id: string };
    const booking = await bookingsService.cancelBooking(bookingId, req.user.id);
    res.status(200).json({
      success: true,
      data: booking,
    });
  }
}

export const bookingsController = new BookingsController();
