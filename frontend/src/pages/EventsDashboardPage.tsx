import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiClientError } from '../api/client';
import {
  getUpcomingEvents,
  searchEvents,
  type EventSearchFilters,
} from '../api/events';
import { BookTicketsModal } from '../components/BookTicketsModal';
import { Navbar } from '../components/Navbar';
import type { BookingItem, EventItem } from '../types/api';
import { formatCurrency, formatEventDateTime, getCategoryPoster } from '../utils/format';

const EMPTY_FILTERS: EventSearchFilters = {
  name: '',
  venue: '',
  category: '',
  minPrice: '',
  maxPrice: '',
  startDate: '',
  endDate: '',
};

export function EventsDashboardPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<EventSearchFilters>(EMPTY_FILTERS);
  const [hasActiveFilters, setHasActiveFilters] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchEvents = useCallback(
    async (targetPage: number, activeFilters: EventSearchFilters, useSearch: boolean) => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const result = useSearch
          ? await searchEvents({ ...activeFilters, page: targetPage, limit: 12 })
          : await getUpcomingEvents(targetPage, 12);

        setEvents(result.items);
        setTotal(result.pagination.total);
        setPage(result.pagination.page);
        setTotalPages(result.pagination.totalPages);
      } catch (err) {
        if (err instanceof ApiClientError) {
          setLoadError(err.message);
        } else {
          setLoadError('Failed to load upcoming events.');
        }
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchEvents(1, EMPTY_FILTERS, false);
  }, [fetchEvents]);

  function handleSearchSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const anyFilterSet = Boolean(
      filters.name?.trim() ||
        filters.venue?.trim() ||
        filters.category?.trim() ||
        filters.minPrice !== '' ||
        filters.maxPrice !== '' ||
        filters.startDate ||
        filters.endDate
    );
    setHasActiveFilters(anyFilterSet);
    void fetchEvents(1, filters, anyFilterSet);
  }

  function handleReset() {
    setFilters(EMPTY_FILTERS);
    setHasActiveFilters(false);
    void fetchEvents(1, EMPTY_FILTERS, false);
  }

  function handleBooked(booking: BookingItem, bookedEvent: EventItem) {
    setSelectedEvent(null);
    setToastMessage(
      `Booked ${booking.tickets} ticket(s) for ${bookedEvent.name} (${formatCurrency(booking.totalPrice)}).`
    );
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === bookedEvent.id
          ? { ...ev, seatsAvailable: Math.max(0, ev.seatsAvailable - booking.tickets) }
          : ev
      )
    );
  }

  const nowMs = Date.now();

  return (
    <div className="min-h-screen flex flex-col justify-between bg-surface">
      <Navbar />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col gap-8">
        {/* Theatre Hero Banner */}
        <section
          className="relative overflow-hidden border-2 border-outline shadow-[6px_6px_0px_#0F172A] p-6 sm:p-10 bg-cover bg-center flex flex-col items-start gap-4"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(15, 23, 42, 0.92), rgba(15, 23, 42, 0.65)), url("/images/theatre-bg.jpg")',
          }}
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 bg-bms-red text-white border-2 border-outline px-3 py-1 shadow-[3px_3px_0px_#0F172A] -rotate-1 font-label text-label-md">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" aria-hidden="true" />
              Live &amp; In Cinemas
            </span>
            <span className="inline-block bg-primary text-on-primary border-2 border-outline px-3 py-1 font-label text-label-sm uppercase">
              PVR INOX • BookMyShow Partner
            </span>
          </div>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-white text-balance">
            Discover &amp; book{' '}
            <span className="inline-block bg-bms-red text-white border-2 border-outline px-2.5 py-0.5 -rotate-1 shadow-[3px_3px_0px_#0F172A]">
              upcoming events
            </span>
          </h1>
          <p className="font-body text-body-lg text-slate-200 text-pretty max-w-prose">
            Browse PVR INOX IMAX premieres, live concerts, stadium sports, and theatre shows with
            real-time seat availability.
          </p>
        </section>

        {/* Search & Filter Bar */}
        <section
          aria-label="Filter events"
          className="bg-surface-container-lowest border-2 border-outline p-5 sm:p-6 shadow-[4px_4px_0px_#0F172A]"
        >
          <form
            onSubmit={handleSearchSubmit}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end"
          >
            <label className="lg:col-span-3 flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-on-surface">Event name</span>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="text"
                  value={filters.name ?? ''}
                  onChange={(e) => setFilters((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Search by event name..."
                  className="w-full bg-surface-container-lowest text-on-surface font-body text-body-sm placeholder:text-on-surface-variant/60 border-2 border-outline rounded-none pl-9 pr-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-tertiary"
                />
              </div>
            </label>

            <label className="lg:col-span-2 flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-on-surface">Venue</span>
              <input
                type="text"
                value={filters.venue ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, venue: e.target.value }))}
                placeholder="Venue..."
                className="w-full bg-surface-container-lowest text-on-surface font-body text-body-sm placeholder:text-on-surface-variant/60 border-2 border-outline rounded-none px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-tertiary"
              />
            </label>

            <label className="lg:col-span-2 flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-on-surface">Category</span>
              <select
                value={filters.category ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
                className="w-full bg-surface-container-lowest text-on-surface font-body text-body-sm border-2 border-outline rounded-none px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-tertiary"
              >
                <option value="">All Categories</option>
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
              </select>
            </label>

            <div className="lg:col-span-2 grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-on-surface">Min (₹)</span>
                <input
                  type="number"
                  min="0"
                  value={filters.minPrice ?? ''}
                  onChange={(e) => setFilters((f) => ({ ...f, minPrice: e.target.value }))}
                  placeholder="0"
                  className="w-full bg-surface-container-lowest text-on-surface font-body text-body-sm tabular-nums placeholder:text-on-surface-variant/60 border-2 border-outline rounded-none px-2.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-tertiary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-on-surface">Max (₹)</span>
                <input
                  type="number"
                  min="0"
                  value={filters.maxPrice ?? ''}
                  onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))}
                  placeholder="250"
                  className="w-full bg-surface-container-lowest text-on-surface font-body text-body-sm tabular-nums placeholder:text-on-surface-variant/60 border-2 border-outline rounded-none px-2.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-tertiary"
                />
              </label>
            </div>

            <div className="lg:col-span-3 grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-on-surface">Start Date</span>
                <input
                  type="date"
                  value={filters.startDate ?? ''}
                  onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
                  className="w-full bg-surface-container-lowest text-on-surface font-body text-body-sm border-2 border-outline rounded-none px-2.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-tertiary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-on-surface">End Date</span>
                <input
                  type="date"
                  value={filters.endDate ?? ''}
                  onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
                  className="w-full bg-surface-container-lowest text-on-surface font-body text-body-sm border-2 border-outline rounded-none px-2.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-tertiary"
                />
              </label>
            </div>

            <div className="sm:col-span-2 lg:col-span-12 flex flex-wrap items-center justify-end gap-3 pt-2 border-t-2 border-outline-variant">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center bg-surface-container-lowest text-on-surface border-2 border-outline rounded-none px-5 py-2.5 shadow-[3px_3px_0px_#0F172A] transition-transform duration-state-change ease-state-change hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#0F172A] cursor-pointer"
              >
                <span className="font-label text-label-md">Reset</span>
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary border-2 border-outline rounded-none px-6 py-2.5 shadow-[3px_3px_0px_#0F172A] transition-transform duration-state-change ease-state-change hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#0F172A] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  search
                </span>
                <span className="font-label text-label-md">Search</span>
              </button>
            </div>
          </form>
        </section>

        {/* Booking Confirmation Toast */}
        {toastMessage && (
          <div
            className="bg-primary-container text-on-primary-container border-2 border-outline p-4 shadow-[4px_4px_0px_#0F172A] flex flex-wrap items-center justify-between gap-4"
            role="status"
            aria-live="polite"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[20px] text-success" aria-hidden="true">
                check_circle
              </span>
              <span className="font-label text-label-md">{toastMessage}</span>
            </div>
            <Link
              to="/my-bookings"
              className="font-label text-label-md text-tertiary underline underline-offset-2 shrink-0"
            >
              View My Bookings →
            </Link>
          </div>
        )}

        {/* Error State */}
        {loadError && (
          <div
            className="bg-error-container text-on-error-container border-2 border-outline p-4 shadow-[4px_4px_0px_#0F172A] flex items-center gap-3"
            role="alert"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              error
            </span>
            <span className="font-label text-label-md">{loadError}</span>
          </div>
        )}

        {/* Events Grid */}
        <section aria-label="Upcoming events list" className="flex flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-headline text-headline-md text-on-surface">Upcoming Events</h2>
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              {total} {total === 1 ? 'event' : 'events'} available
            </span>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-64 bg-surface-container-lowest border-2 border-outline p-6 shadow-[6px_6px_0px_#0F172A] animate-pulse"
                />
              ))}
            </div>
          ) : events.length === 0 ? (
            <div className="bg-surface-container-lowest border-2 border-outline p-8 text-center shadow-[4px_4px_0px_#0F172A]">
              <p className="font-headline text-title-lg text-on-surface">
                No matching events found
              </p>
              <p className="font-body text-body-md text-on-surface-variant mt-1">
                Try clearing a filter or checking back later for new premieres.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {events.map((ev) => {
                const isPast = new Date(ev.dateTime).getTime() <= nowMs;
                const isSoldOut = ev.seatsAvailable === 0;
                const isDisabled = isSoldOut || isPast;

                return (
                  <article
                    key={ev.id}
                    className="group h-full bg-surface-container-lowest text-on-surface border-2 border-outline rounded-none shadow-[6px_6px_0px_#0F172A] flex flex-col justify-between overflow-hidden"
                  >
                    {/* Poster Header */}
                    <div>
                      <div className="relative h-44 w-full border-b-2 border-outline overflow-hidden bg-inverse-surface">
                        <img
                          src={getCategoryPoster(ev.category)}
                          alt={ev.name}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-slate-950/30" />
                        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                          <span className="bg-bms-red text-white border border-outline px-2.5 py-0.5 font-label text-label-sm shadow-[2px_2px_0px_#0F172A]">
                            {ev.eventCode}
                          </span>
                          <span className="bg-primary-container text-on-primary-container border border-outline px-2.5 py-0.5 font-label text-label-sm uppercase">
                            {ev.category}
                          </span>
                        </div>
                      </div>

                      <div className="p-5 flex flex-col gap-3">
                        <h3 className="font-headline text-title-lg text-on-surface leading-snug">
                          {ev.name}
                        </h3>

                        <div className="flex flex-col gap-2">
                          <div className="flex items-center gap-2 text-on-surface-variant">
                            <span
                              className="material-symbols-outlined text-[18px] text-bms-red shrink-0"
                              aria-hidden="true"
                            >
                              location_on
                            </span>
                            <span className="font-body text-body-sm">{ev.venue}</span>
                          </div>
                          <div className="flex items-center gap-2 text-on-surface-variant">
                            <span
                              className="material-symbols-outlined text-[18px] text-tertiary shrink-0"
                              aria-hidden="true"
                            >
                              calendar_today
                            </span>
                            <span className="font-body text-body-sm tabular-nums">
                              {formatEventDateTime(ev.dateTime)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 pt-1">
                            <span
                              className="material-symbols-outlined text-[18px] text-on-surface shrink-0"
                              aria-hidden="true"
                            >
                              event_seat
                            </span>
                            <span
                              className={
                                isSoldOut || isPast
                                  ? 'bg-secondary-container text-bms-red border-2 border-outline px-2.5 py-0.5 font-label text-label-sm'
                                  : 'bg-primary-container text-on-primary-container border-2 border-outline px-2.5 py-0.5 font-label text-label-sm tabular-nums'
                              }
                            >
                              {isPast
                                ? 'STARTED'
                                : isSoldOut
                                  ? 'SOLD OUT'
                                  : `${ev.seatsAvailable} seats left`}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <footer className="px-5 py-4 border-t-2 border-outline-variant flex items-center justify-between gap-3 bg-surface-container-low">
                      <span className="font-headline text-headline-md text-on-surface tabular-nums">
                        {formatCurrency(ev.ticketPrice)}
                      </span>
                      {isDisabled ? (
                        <button
                          type="button"
                          disabled
                          className="inline-flex items-center justify-center gap-1.5 bg-surface-container text-on-surface-variant border-2 border-outline-variant px-4 py-2.5 cursor-not-allowed"
                        >
                          <span className="font-label text-label-md">
                            {isPast ? 'Started' : 'Sold Out'}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedEvent(ev)}
                          className="inline-flex items-center justify-center gap-1.5 bg-bms-red text-white border-2 border-outline px-4 py-2.5 shadow-[3px_3px_0px_#0F172A] transition-transform duration-state-change ease-state-change hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#0F172A] cursor-pointer"
                        >
                          <span className="font-label text-label-md">Book Tickets</span>
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            arrow_forward
                          </span>
                        </button>
                      )}
                    </footer>
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => void fetchEvents(page - 1, filters, hasActiveFilters)}
                className="px-4 py-2 bg-surface-container-lowest border-2 border-outline font-label text-label-md shadow-[3px_3px_0px_#0F172A] disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <span className="font-label text-label-md tabular-nums">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => void fetchEvents(page + 1, filters, hasActiveFilters)}
                className="px-4 py-2 bg-surface-container-lowest border-2 border-outline font-label text-label-md shadow-[3px_3px_0px_#0F172A] disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </section>
      </main>

      {selectedEvent && (
        <BookTicketsModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBooked={handleBooked}
        />
      )}

      {/* Shared Footer */}
      <footer className="w-full border-t-2 border-outline-variant py-5 px-6 bg-surface-container-lowest">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <span className="font-body text-body-sm text-on-surface-variant">
            © 2026 PVR INOX EventPass. Fast, verified seat reservations.
          </span>
          <div className="flex items-center gap-6">
            <a
              href="#privacy"
              className="font-body text-body-sm text-on-surface-variant hover:text-on-surface"
            >
              Privacy
            </a>
            <a
              href="#terms"
              className="font-body text-body-sm text-on-surface-variant hover:text-on-surface"
            >
              Terms
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
