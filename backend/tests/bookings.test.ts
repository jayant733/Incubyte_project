import request from 'supertest';
import { BookingStatus, UserRole } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/prisma';
import { createTestUser, futureDateIso, pastDateIso } from './helpers';

const app = createApp();

describe('Bookings API', () => {
  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates totalPrice, stores CONFIRMED booking, and decrements seatsAvailable', async () => {
      const { user, token } = await createTestUser({ role: UserRole.USER });

      const event = await prisma.event.create({
        data: {
          eventCode: 'BOOK-001',
          name: 'Symphony Night',
          venue: 'Grand Opera',
          category: 'concert',
          dateTime: new Date(futureDateIso(10)),
          ticketPrice: 49.99,
          seatsAvailable: 10,
        },
      });

      const response = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 3 });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toMatchObject({
        userId: user.id,
        eventId: event.id,
        tickets: 3,
        totalPrice: 149.97,
        status: BookingStatus.CONFIRMED,
      });
      expect(response.body.data.bookedAt).toBeTypeOf('string');

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(7);
    });

    it('rejects 0, negative, or fractional ticket counts without changing seatsAvailable', async () => {
      const { token } = await createTestUser({ role: UserRole.USER });

      const event = await prisma.event.create({
        data: {
          eventCode: 'BOOK-VAL',
          name: 'Validation Show',
          venue: 'Club A',
          category: 'concert',
          dateTime: new Date(futureDateIso(5)),
          ticketPrice: 20,
          seatsAvailable: 15,
        },
      });

      for (const invalidTickets of [0, -2, 1.5]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send({ tickets: invalidTickets });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
      }

      const unchangedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchangedEvent?.seatsAvailable).toBe(15);
    });

    it('rejects booking when requested tickets exceed seatsAvailable without changing seats', async () => {
      const { token } = await createTestUser({ role: UserRole.USER });

      const event = await prisma.event.create({
        data: {
          eventCode: 'BOOK-CAP',
          name: 'Limited Show',
          venue: 'Small Room',
          category: 'theatre',
          dateTime: new Date(futureDateIso(4)),
          ticketPrice: 35,
          seatsAvailable: 2,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);

      const unchangedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchangedEvent?.seatsAvailable).toBe(2);
    });

    it('rejects booking for an event whose dateTime has already passed', async () => {
      const { token } = await createTestUser({ role: UserRole.USER });

      const pastEvent = await prisma.event.create({
        data: {
          eventCode: 'BOOK-PAST',
          name: 'Yesterday Concert',
          venue: 'Arena',
          category: 'concert',
          dateTime: new Date(pastDateIso(1)),
          ticketPrice: 40,
          seatsAvailable: 20,
        },
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('prevents overselling under simultaneous concurrent booking requests', async () => {
      const userA = await createTestUser({ role: UserRole.USER });
      const userB = await createTestUser({ role: UserRole.USER });

      const event = await prisma.event.create({
        data: {
          eventCode: 'BOOK-CONC',
          name: 'Hot Ticket Event',
          venue: 'Main Stage',
          category: 'concert',
          dateTime: new Date(futureDateIso(8)),
          ticketPrice: 100,
          seatsAvailable: 3,
        },
      });

      const [resA, resB] = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userA.token}`)
          .send({ tickets: 2 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userB.token}`)
          .send({ tickets: 2 }),
      ]);

      const statuses = [resA.status, resB.status].sort();
      expect(statuses).toEqual([201, 400]);

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(1);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows admin to add seats and forbids non-admin users', async () => {
      const { token: adminToken } = await createTestUser({ role: UserRole.ADMIN });
      const { token: userToken } = await createTestUser({ role: UserRole.USER });

      const event = await prisma.event.create({
        data: {
          eventCode: 'SEATS-1',
          name: 'Expandable Conf',
          venue: 'Hall 1',
          category: 'conference',
          dateTime: new Date(futureDateIso(6)),
          ticketPrice: 80,
          seatsAvailable: 10,
        },
      });

      const forbiddenRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 50 });

      expect(forbiddenRes.status).toBe(403);

      const adminRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(adminRes.status).toBe(200);
      expect(adminRes.body.data.seatsAvailable).toBe(60);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the authenticated user bookings with event details', async () => {
      const userA = await createTestUser({ role: UserRole.USER });
      const userB = await createTestUser({ role: UserRole.USER });

      const event = await prisma.event.create({
        data: {
          eventCode: 'ME-001',
          name: 'Comedy Special',
          venue: 'Laugh Factory',
          category: 'theatre',
          dateTime: new Date(futureDateIso(9)),
          ticketPrice: 30,
          seatsAvailable: 50,
        },
      });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userB.token}`)
        .send({ tickets: 4 });

      const resA = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userA.token}`);

      expect(resA.status).toBe(200);
      expect(resA.body.data.items).toHaveLength(1);
      expect(resA.body.data.items[0].tickets).toBe(2);
      expect(resA.body.data.items[0].event.eventCode).toBe('ME-001');
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels a booking, restores seatsAvailable, and rejects double cancellation', async () => {
      const { token } = await createTestUser({ role: UserRole.USER });

      const event = await prisma.event.create({
        data: {
          eventCode: 'CANC-1',
          name: 'Cancellable Event',
          venue: 'Arena',
          category: 'sports',
          dateTime: new Date(futureDateIso(5)),
          ticketPrice: 55,
          seatsAvailable: 10,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 4 });

      const bookingId = bookRes.body.data.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.status).toBe(BookingStatus.CANCELLED);

      const restoredEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(restoredEvent?.seatsAvailable).toBe(10);

      const secondCancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      expect(secondCancelRes.status).toBe(400);
    });

    it('forbids another user from cancelling someone else booking (403)', async () => {
      const owner = await createTestUser({ role: UserRole.USER });
      const attacker = await createTestUser({ role: UserRole.USER });

      const event = await prisma.event.create({
        data: {
          eventCode: 'CANC-OWN',
          name: 'Owner Only Event',
          venue: 'Arena',
          category: 'concert',
          dateTime: new Date(futureDateIso(5)),
          ticketPrice: 25,
          seatsAvailable: 10,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ tickets: 2 });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookRes.body.data.id}/cancel`)
        .set('Authorization', `Bearer ${attacker.token}`);

      expect(cancelRes.status).toBe(403);
    });

    it('rejects cancellation after the event has already started', async () => {
      const { user, token } = await createTestUser({ role: UserRole.USER });

      const startedEvent = await prisma.event.create({
        data: {
          eventCode: 'CANC-PAST',
          name: 'Already Started',
          venue: 'Arena',
          category: 'sports',
          dateTime: new Date(pastDateIso(1)),
          ticketPrice: 50,
          seatsAvailable: 10,
        },
      });

      const booking = await prisma.booking.create({
        data: {
          userId: user.id,
          eventId: startedEvent.id,
          tickets: 2,
          totalPrice: 100,
          status: BookingStatus.CONFIRMED,
        },
      });

      const cancelRes = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      expect(cancelRes.status).toBe(400);
    });
  });
});
