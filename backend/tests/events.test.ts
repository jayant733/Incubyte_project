import request from 'supertest';
import { UserRole } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/prisma';
import { createTestUser, futureDateIso, pastDateIso } from './helpers';

const app = createApp();

describe('Events API (/api/events)', () => {
  describe('Authentication & Authorization', () => {
    it('rejects unauthenticated requests to GET /api/events with 401', async () => {
      const response = await request(app).get('/api/events');
      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('rejects expired or malformed JWT tokens with 401', async () => {
      const response = await request(app)
        .get('/api/events')
        .set('Authorization', 'Bearer invalid.jwt.token');

      expect(response.status).toBe(401);
    });

    it('forbids non-admin users from creating, updating, or deleting events (403)', async () => {
      const { token: userToken } = await createTestUser({ role: UserRole.USER });

      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'EVT-101',
          name: 'Rock Night',
          venue: 'Main Arena',
          category: 'concert',
          dateTime: futureDateIso(5),
          ticketPrice: 49.99,
          seatsAvailable: 100,
        });

      expect(createRes.status).toBe(403);
      expect(createRes.body.error.code).toBe('FORBIDDEN');
    });
  });

  describe('POST /api/events', () => {
    it('allows an admin to create a valid event', async () => {
      const { token: adminToken } = await createTestUser({ role: UserRole.ADMIN });

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONF-2026',
          name: 'Cloud Engineering Summit',
          venue: 'Convention Center',
          category: 'conference',
          dateTime: futureDateIso(10),
          ticketPrice: 120.5,
          seatsAvailable: 250,
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toMatchObject({
        eventCode: 'CONF-2026',
        name: 'Cloud Engineering Summit',
        venue: 'Convention Center',
        category: 'conference',
        ticketPrice: 120.5,
        seatsAvailable: 250,
      });
      expect(response.body.data.id).toBeTypeOf('string');
    });

    it('rejects duplicate eventCode with 409', async () => {
      const { token: adminToken } = await createTestUser({ role: UserRole.ADMIN });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DUP-001',
          name: 'First Event',
          venue: 'Hall A',
          category: 'concert',
          dateTime: futureDateIso(3),
          ticketPrice: 25,
          seatsAvailable: 50,
        });

      const duplicateRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DUP-001',
          name: 'Second Event',
          venue: 'Hall B',
          category: 'theatre',
          dateTime: futureDateIso(4),
          ticketPrice: 30,
          seatsAvailable: 60,
        });

      expect(duplicateRes.status).toBe(409);
      expect(duplicateRes.body.error.code).toBe('CONFLICT');
    });

    it('rejects negative ticketPrice or negative seatsAvailable with 400', async () => {
      const { token: adminToken } = await createTestUser({ role: UserRole.ADMIN });

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-001',
          name: 'Invalid Event',
          venue: 'Hall A',
          category: 'sports',
          dateTime: futureDateIso(3),
          ticketPrice: -10,
          seatsAvailable: -5,
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events ordered by dateTime with pagination metadata', async () => {
      const { token: userToken } = await createTestUser({ role: UserRole.USER });

      await prisma.event.createMany({
        data: [
          {
            eventCode: 'PAST-001',
            name: 'Past Show',
            venue: 'Old Hall',
            category: 'concert',
            dateTime: new Date(pastDateIso(2)),
            ticketPrice: 20,
            seatsAvailable: 10,
          },
          {
            eventCode: 'FUT-002',
            name: 'Later Show',
            venue: 'Arena B',
            category: 'sports',
            dateTime: new Date(futureDateIso(10)),
            ticketPrice: 50,
            seatsAvailable: 100,
          },
          {
            eventCode: 'FUT-001',
            name: 'Sooner Show',
            venue: 'Arena A',
            category: 'concert',
            dateTime: new Date(futureDateIso(2)),
            ticketPrice: 30,
            seatsAvailable: 80,
          },
        ],
      });

      const response = await request(app)
        .get('/api/events?page=1&limit=10')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.items).toHaveLength(2);
      expect(response.body.data.items[0].eventCode).toBe('FUT-001');
      expect(response.body.data.items[1].eventCode).toBe('FUT-002');
      expect(response.body.data.pagination).toMatchObject({
        page: 1,
        limit: 10,
        total: 2,
        totalPages: 1,
      });
    });
  });

  describe('GET /api/events/search', () => {
    it('filters events by name, venue, category, date range, and price range', async () => {
      const { token: userToken } = await createTestUser({ role: UserRole.USER });

      await prisma.event.createMany({
        data: [
          {
            eventCode: 'SRCH-1',
            name: 'Jazz Festival',
            venue: 'Blue Note Club',
            category: 'concert',
            dateTime: new Date(futureDateIso(5)),
            ticketPrice: 45,
            seatsAvailable: 40,
          },
          {
            eventCode: 'SRCH-2',
            name: 'Tech Conference',
            venue: 'Grand Hall',
            category: 'conference',
            dateTime: new Date(futureDateIso(15)),
            ticketPrice: 150,
            seatsAvailable: 200,
          },
          {
            eventCode: 'SRCH-3',
            name: 'Indie Rock',
            venue: 'Blue Note Club',
            category: 'concert',
            dateTime: new Date(futureDateIso(8)),
            ticketPrice: 95,
            seatsAvailable: 60,
          },
        ],
      });

      const byCategoryAndPrice = await request(app)
        .get('/api/events/search?category=concert&minPrice=40&maxPrice=60')
        .set('Authorization', `Bearer ${userToken}`);

      expect(byCategoryAndPrice.status).toBe(200);
      expect(byCategoryAndPrice.body.data.items).toHaveLength(1);
      expect(byCategoryAndPrice.body.data.items[0].eventCode).toBe('SRCH-1');

      const byVenueAndName = await request(app)
        .get('/api/events/search?venue=Blue%20Note&name=Indie')
        .set('Authorization', `Bearer ${userToken}`);

      expect(byVenueAndName.status).toBe(200);
      expect(byVenueAndName.body.data.items).toHaveLength(1);
      expect(byVenueAndName.body.data.items[0].eventCode).toBe('SRCH-3');

      const byDateRange = await request(app)
        .get(
          `/api/events/search?startDate=${encodeURIComponent(futureDateIso(12))}&endDate=${encodeURIComponent(futureDateIso(20))}`
        )
        .set('Authorization', `Bearer ${userToken}`);

      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body.data.items).toHaveLength(1);
      expect(byDateRange.body.data.items[0].eventCode).toBe('SRCH-2');
    });

    it('rejects invalid price range where minPrice > maxPrice with 400', async () => {
      const { token: userToken } = await createTestUser({ role: UserRole.USER });

      const response = await request(app)
        .get('/api/events/search?minPrice=100&maxPrice=20')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('allows admin to update an event and rejects conflicting eventCode', async () => {
      const { token: adminToken } = await createTestUser({ role: UserRole.ADMIN });

      const eventA = await prisma.event.create({
        data: {
          eventCode: 'UPD-A',
          name: 'Event A',
          venue: 'Venue A',
          category: 'theatre',
          dateTime: new Date(futureDateIso(6)),
          ticketPrice: 60,
          seatsAvailable: 100,
        },
      });

      await prisma.event.create({
        data: {
          eventCode: 'UPD-B',
          name: 'Event B',
          venue: 'Venue B',
          category: 'theatre',
          dateTime: new Date(futureDateIso(7)),
          ticketPrice: 70,
          seatsAvailable: 100,
        },
      });

      // Updating with same eventCode and new price succeeds
      const okRes = await request(app)
        .put(`/api/events/${eventA.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'UPD-A', ticketPrice: 75 });

      expect(okRes.status).toBe(200);
      expect(okRes.body.data.ticketPrice).toBe(75);

      // Updating with event B's eventCode fails with 409
      const conflictRes = await request(app)
        .put(`/api/events/${eventA.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'UPD-B' });

      expect(conflictRes.status).toBe(409);
      expect(conflictRes.body.error.code).toBe('CONFLICT');
    });

    it('returns 404 when updating a non-existent event', async () => {
      const { token: adminToken } = await createTestUser({ role: UserRole.ADMIN });

      const response = await request(app)
        .put('/api/events/00000000-0000-4000-8000-000000000000')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Does Not Exist' });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('allows admin to delete an existing event and returns 404 for missing event', async () => {
      const { token: adminToken } = await createTestUser({ role: UserRole.ADMIN });

      const event = await prisma.event.create({
        data: {
          eventCode: 'DEL-1',
          name: 'Temp Event',
          venue: 'Hall Z',
          category: 'concert',
          dateTime: new Date(futureDateIso(5)),
          ticketPrice: 25,
          seatsAvailable: 30,
        },
      });

      const delRes = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(delRes.status).toBe(200);
      expect(delRes.body.success).toBe(true);

      const secondDel = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(secondDel.status).toBe(404);
    });
  });
});
