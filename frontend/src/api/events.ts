import type { BookingItem, EventItem } from '../types/api';
import { apiRequest } from './client';

export interface PaginatedData<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export function getUpcomingEvents(page = 1, limit = 20): Promise<PaginatedData<EventItem>> {
  return apiRequest<PaginatedData<EventItem>>(`/api/events?page=${page}&limit=${limit}`);
}

export function searchEvents(filters: EventSearchFilters): Promise<PaginatedData<EventItem>> {
  const params = new URLSearchParams();

  if (filters.name?.trim()) params.set('name', filters.name.trim());
  if (filters.venue?.trim()) params.set('venue', filters.venue.trim());
  if (filters.category?.trim()) params.set('category', filters.category.trim().toLowerCase());
  if (filters.minPrice !== undefined && filters.minPrice !== '') {
    params.set('minPrice', filters.minPrice);
  }
  if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
    params.set('maxPrice', filters.maxPrice);
  }
  if (filters.startDate) {
    params.set('startDate', `${filters.startDate}T00:00:00.000Z`);
  }
  if (filters.endDate) {
    params.set('endDate', `${filters.endDate}T23:59:59.999Z`);
  }
  params.set('page', String(filters.page ?? 1));
  params.set('limit', String(filters.limit ?? 20));

  return apiRequest<PaginatedData<EventItem>>(`/api/events/search?${params.toString()}`);
}

export function bookEventTickets(eventId: string, tickets: number): Promise<BookingItem> {
  return apiRequest<BookingItem>(`/api/events/${eventId}/book`, {
    method: 'POST',
    body: JSON.stringify({ tickets }),
  });
}

export interface EventMutationPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export function createEvent(payload: EventMutationPayload): Promise<EventItem> {
  return apiRequest<EventItem>('/api/events', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateEvent(
  eventId: string,
  payload: Partial<EventMutationPayload>
): Promise<EventItem> {
  return apiRequest<EventItem>(`/api/events/${eventId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteEvent(eventId: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/api/events/${eventId}`, {
    method: 'DELETE',
  });
}

export function addEventSeats(eventId: string, seats: number): Promise<EventItem> {
  return apiRequest<EventItem>(`/api/events/${eventId}/add-seats`, {
    method: 'POST',
    body: JSON.stringify({ seats }),
  });
}
