import { Event } from '@prisma/client';
import { ConflictError, NotFoundError } from '../../errors/AppError';
import { logger } from '../../config/logger';
import { eventsRepository, EventsRepository } from './events.repository';
import {
  CreateEventInput,
  PaginationQuery,
  SearchEventsQuery,
  UpdateEventInput,
} from './events.schema';

export interface PaginatedResult<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

function formatPagination<T>(
  items: T[],
  total: number,
  page: number,
  limit: number
): PaginatedResult<T> {
  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export class EventsService {
  constructor(private readonly repository: EventsRepository = eventsRepository) {}

  async createEvent(input: CreateEventInput): Promise<Event> {
    const existing = await this.repository.findByEventCode(input.eventCode);
    if (existing) {
      throw new ConflictError(`An event with code "${input.eventCode}" already exists`);
    }

    const event = await this.repository.create({
      eventCode: input.eventCode,
      name: input.name,
      venue: input.venue,
      category: input.category.toLowerCase(),
      dateTime: new Date(input.dateTime),
      ticketPrice: Math.round(input.ticketPrice * 100) / 100,
      seatsAvailable: input.seatsAvailable,
    });

    logger.info({ eventId: event.id, eventCode: event.eventCode }, 'Event created');
    return event;
  }

  async listUpcomingEvents(query: PaginationQuery): Promise<PaginatedResult<Event>> {
    const { items, total } = await this.repository.findUpcoming(query.page, query.limit);
    return formatPagination(items, total, query.page, query.limit);
  }

  async searchEvents(query: SearchEventsQuery): Promise<PaginatedResult<Event>> {
    const { items, total } = await this.repository.search({
      name: query.name,
      venue: query.venue,
      category: query.category?.toLowerCase(),
      startDate: query.startDate ? new Date(query.startDate) : undefined,
      endDate: query.endDate ? new Date(query.endDate) : undefined,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      page: query.page,
      limit: query.limit,
    });

    return formatPagination(items, total, query.page, query.limit);
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<Event> {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (input.eventCode && input.eventCode !== existing.eventCode) {
      const codeOwner = await this.repository.findByEventCode(input.eventCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new ConflictError(`An event with code "${input.eventCode}" already exists`);
      }
    }

    const updated = await this.repository.update(id, {
      ...(input.eventCode !== undefined ? { eventCode: input.eventCode } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.venue !== undefined ? { venue: input.venue } : {}),
      ...(input.category !== undefined ? { category: input.category.toLowerCase() } : {}),
      ...(input.dateTime !== undefined ? { dateTime: new Date(input.dateTime) } : {}),
      ...(input.ticketPrice !== undefined
        ? { ticketPrice: Math.round(input.ticketPrice * 100) / 100 }
        : {}),
      ...(input.seatsAvailable !== undefined ? { seatsAvailable: input.seatsAvailable } : {}),
    });

    logger.info({ eventId: updated.id }, 'Event updated');
    return updated;
  }

  async deleteEvent(id: string): Promise<void> {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    await this.repository.delete(id);
    logger.info({ eventId: id }, 'Event deleted');
  }
}

export const eventsService = new EventsService();
