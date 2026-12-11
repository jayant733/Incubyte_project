import { Request, Response } from 'express';
import { eventsService } from './events.service';
import {
  CreateEventInput,
  PaginationQuery,
  SearchEventsQuery,
  UpdateEventInput,
} from './events.schema';

export class EventsController {
  async create(req: Request, res: Response): Promise<void> {
    const event = await eventsService.createEvent(req.body as CreateEventInput);
    res.status(201).json({
      success: true,
      data: event,
    });
  }

  async listUpcoming(_req: Request, res: Response): Promise<void> {
    const query = res.locals.validatedQuery as PaginationQuery;
    const result = await eventsService.listUpcomingEvents(query);
    res.status(200).json({
      success: true,
      data: result,
    });
  }

  async search(_req: Request, res: Response): Promise<void> {
    const query = res.locals.validatedQuery as SearchEventsQuery;
    const result = await eventsService.searchEvents(query);
    res.status(200).json({
      success: true,
      data: result,
    });
  }

  async update(req: Request, res: Response): Promise<void> {
    const { id } = res.locals.validatedParams as { id: string };
    const updated = await eventsService.updateEvent(id, req.body as UpdateEventInput);
    res.status(200).json({
      success: true,
      data: updated,
    });
  }

  async remove(_req: Request, res: Response): Promise<void> {
    const { id } = res.locals.validatedParams as { id: string };
    await eventsService.deleteEvent(id);
    res.status(200).json({
      success: true,
      data: { message: 'Event deleted successfully' },
    });
  }
}

export const eventsController = new EventsController();
