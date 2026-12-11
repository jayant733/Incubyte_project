import { Booking, Event } from '@prisma/client';
import { logger } from '../../config/logger';
import { PaginationQuery } from '../events/events.schema';
import { PaginatedResult } from '../events/events.service';
import {
  bookingsRepository,
  BookingsRepository,
  BookingWithEvent,
} from './bookings.repository';

export class BookingsService {
  constructor(private readonly repository: BookingsRepository = bookingsRepository) {}

  async bookTickets(userId: string, eventId: string, tickets: number): Promise<Booking> {
    const booking = await this.repository.createAtomicBooking(userId, eventId, tickets);
    logger.info(
      { bookingId: booking.id, userId, eventId, tickets, totalPrice: booking.totalPrice },
      'Tickets booked'
    );
    return booking;
  }

  async addSeats(eventId: string, seats: number): Promise<Event> {
    const event = await this.repository.addSeats(eventId, seats);
    logger.info({ eventId, addedSeats: seats, seatsAvailable: event.seatsAvailable }, 'Seats added to event');
    return event;
  }

  async getMyBookings(
    userId: string,
    query: PaginationQuery
  ): Promise<PaginatedResult<BookingWithEvent>> {
    const { items, total } = await this.repository.findByUser(userId, query.page, query.limit);
    return {
      items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async cancelBooking(bookingId: string, userId: string): Promise<Booking> {
    const cancelled = await this.repository.cancelAtomicBooking(bookingId, userId);
    logger.info({ bookingId, userId, restoredTickets: cancelled.tickets }, 'Booking cancelled');
    return cancelled;
  }
}

export const bookingsService = new BookingsService();
