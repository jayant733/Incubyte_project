import { Event, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minPrice?: number;
  maxPrice?: number;
  page: number;
  limit: number;
}

export interface PaginatedEvents {
  items: Event[];
  total: number;
}

export class EventsRepository {
  async findById(id: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { id } });
  }

  async findByEventCode(eventCode: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { eventCode } });
  }

  async create(data: Prisma.EventCreateInput): Promise<Event> {
    return prisma.event.create({ data });
  }

  async update(id: string, data: Prisma.EventUpdateInput): Promise<Event> {
    return prisma.event.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.event.delete({ where: { id } });
  }

  async findUpcoming(page: number, limit: number): Promise<PaginatedEvents> {
    const now = new Date();
    const where: Prisma.EventWhereInput = {
      dateTime: { gte: now },
    };

    const [items, total] = await prisma.$transaction([
      prisma.event.findMany({
        where,
        orderBy: { dateTime: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.event.count({ where }),
    ]);

    return { items, total };
  }

  async search(filters: EventSearchFilters): Promise<PaginatedEvents> {
    const where: Prisma.EventWhereInput = {};

    if (filters.name) {
      where.name = { contains: filters.name };
    }
    if (filters.venue) {
      where.venue = { contains: filters.venue };
    }
    if (filters.category) {
      where.category = { equals: filters.category };
    }
    if (filters.startDate || filters.endDate) {
      where.dateTime = {
        ...(filters.startDate ? { gte: filters.startDate } : {}),
        ...(filters.endDate ? { lte: filters.endDate } : {}),
      };
    }
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      where.ticketPrice = {
        ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
        ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
      };
    }

    const [items, total] = await prisma.$transaction([
      prisma.event.findMany({
        where,
        orderBy: { dateTime: 'asc' },
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit,
      }),
      prisma.event.count({ where }),
    ]);

    return { items, total };
  }
}

export const eventsRepository = new EventsRepository();
