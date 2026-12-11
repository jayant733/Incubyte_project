import type { BookingItem } from '../types/api';
import { apiRequest } from './client';
import type { PaginatedData } from './events';

export function getMyBookings(page = 1, limit = 20): Promise<PaginatedData<BookingItem>> {
  return apiRequest<PaginatedData<BookingItem>>(`/api/bookings/me?page=${page}&limit=${limit}`);
}

export function cancelBooking(bookingId: string): Promise<BookingItem> {
  return apiRequest<BookingItem>(`/api/bookings/${bookingId}/cancel`, {
    method: 'POST',
  });
}
