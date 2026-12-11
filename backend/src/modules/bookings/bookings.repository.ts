import { Booking, BookingStatus, Event } from '@prisma/client';
import { prisma } from '../../config/prisma';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '../../errors/AppError';

export interface BookingWithEvent extends Booking {
  event: Event;
}

export class BookingsRepository {
  async createAtomicBooking(userId: string, eventId: string, tickets: number): Promise<Booking> {
    return prisma.$transaction(async (tx) => {
      const now = new Date();

      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      if (event.dateTime <= now) {
        throw new BadRequestError('Cannot book tickets for an event that has already started or passed');
      }

      const updated = await tx.event.updateMany({
        where: {
          id: eventId,
          dateTime: { gt: now },
          seatsAvailable: { gte: tickets },
        },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      if (updated.count === 0) {
        throw new BadRequestError('Not enough seats available for this booking');
      }

      const totalPrice = Math.round(event.ticketPrice * tickets * 100) / 100;

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          status: BookingStatus.CONFIRMED,
        },
      });
    });
  }

  async addSeats(eventId: string, seats: number): Promise<Event> {
    const existing = await prisma.event.findUnique({ where: { id: eventId } });
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    return prisma.event.update({
      where: { id: eventId },
      data: {
        seatsAvailable: { increment: seats },
      },
    });
  }

  async findByUser(
    userId: string,
    page: number,
    limit: number
  ): Promise<{ items: BookingWithEvent[]; total: number }> {
    const where = { userId };

    const [items, total] = await prisma.$transaction([
      prisma.booking.findMany({
        where,
        include: { event: true },
        orderBy: { bookedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.booking.count({ where }),
    ]);

    return { items, total };
  }

  async cancelAtomicBooking(bookingId: string, userId: string): Promise<Booking> {
    return prisma.$transaction(async (tx) => {
      const now = new Date();

      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }

      if (booking.status === BookingStatus.CANCELLED) {
        throw new BadRequestError('This booking has already been cancelled');
      }

      if (booking.event.dateTime <= now) {
        throw new BadRequestError('Cannot cancel a booking after the event has started');
      }

      const updated = await tx.booking.updateMany({
        where: {
          id: bookingId,
          userId,
          status: BookingStatus.CONFIRMED,
        },
        data: {
          status: BookingStatus.CANCELLED,
          cancelledAt: now,
        },
      });

      if (updated.count === 0) {
        throw new BadRequestError('This booking has already been cancelled');
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: {
          seatsAvailable: { increment: booking.tickets },
        },
      });

      const cancelled = await tx.booking.findUnique({ where: { id: bookingId } });
      return cancelled!;
    });
  }
}

export const bookingsRepository = new BookingsRepository();
