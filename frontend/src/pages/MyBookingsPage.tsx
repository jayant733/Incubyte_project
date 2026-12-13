import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelBooking, getMyBookings } from '../api/bookings';
import { ApiClientError } from '../api/client';
import { Navbar } from '../components/Navbar';
import type { BookingItem } from '../types/api';
import {
  formatCurrency,
  formatEventDateTime,
  formatShortDate,
  getCategoryPoster,
} from '../utils/format';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const fetchBookings = useCallback(async (targetPage: number) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await getMyBookings(targetPage, 20);
      setBookings(result.items);
      setPage(result.pagination.page);
      setTotalPages(result.pagination.totalPages);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setLoadError(err.message);
      } else {
        setLoadError('Failed to load your bookings.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBookings(1);
  }, [fetchBookings]);

  async function handleCancel(booking: BookingItem) {
    setFeedbackMessage(null);
    setLoadError(null);
    setCancellingId(booking.id);
    try {
      const updated = await cancelBooking(booking.id);
      setBookings((prev) =>
        prev.map((item) =>
          item.id === booking.id
            ? { ...item, status: updated.status, cancelledAt: updated.cancelledAt }
            : item
        )
      );
      setFeedbackMessage(
        `Booking for ${booking.event?.name ?? 'event'} has been cancelled and seats returned.`
      );
    } catch (err) {
      if (err instanceof ApiClientError) {
        setLoadError(err.message);
      } else {
        setLoadError('Could not cancel booking. Please try again.');
      }
    } finally {
      setCancellingId(null);
    }
  }

  const nowMs = Date.now();

  return (
    <div className="min-h-screen flex flex-col justify-between bg-surface">
      <Navbar />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col gap-8">
        {/* Compact Theatre Header */}
        <section
          className="relative overflow-hidden border-2 border-outline shadow-[6px_6px_0px_#0F172A] p-6 sm:p-8 bg-cover bg-center flex flex-col items-start gap-3"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(15, 23, 42, 0.92), rgba(15, 23, 42, 0.68)), url("/images/theatre-bg.jpg")',
          }}
        >
          <span className="inline-block bg-primary-container text-on-primary-container border-2 border-outline px-3 py-1 shadow-[3px_3px_0px_#0F172A] -rotate-2 font-label text-label-md">
            Your Passes
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-white text-balance">
            My{' '}
            <span className="inline-block bg-bms-red text-white border-2 border-outline px-2.5 py-0.5 rotate-1 shadow-[3px_3px_0px_#0F172A]">
              Bookings
            </span>
          </h1>
          <p className="font-body text-body-lg text-slate-200 text-pretty max-w-prose">
            View your confirmed tickets, total paid, and cancel bookings before the event starts.
          </p>
        </section>

        {/* Cancellation Feedback Banner */}
        {feedbackMessage && (
          <div
            className="bg-secondary-container text-on-secondary-container border-2 border-outline p-4 shadow-[4px_4px_0px_#0F172A] flex items-center gap-3"
            role="status"
            aria-live="polite"
          >
            <span className="material-symbols-outlined text-[20px] text-error shrink-0" aria-hidden="true">
              info
            </span>
            <span className="font-label text-label-md">{feedbackMessage}</span>
          </div>
        )}

        {/* Error Banner */}
        {loadError && (
          <div
            className="bg-error-container text-on-error-container border-2 border-outline p-4 shadow-[4px_4px_0px_#0F172A] flex items-center gap-3"
            role="alert"
          >
            <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
              error
            </span>
            <span className="font-label text-label-md">{loadError}</span>
          </div>
        )}

        {/* Bookings List */}
        <section aria-label="Your bookings" className="flex flex-col gap-5">
          {isLoading ? (
            <div className="flex flex-col gap-5">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="h-32 bg-surface-container-lowest border-2 border-outline p-6 shadow-[4px_4px_0px_#0F172A] animate-pulse"
                />
              ))}
            </div>
          ) : bookings.length === 0 ? (
            <div className="bg-surface-container-low border-2 border-dashed border-outline-variant p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span
                  className="material-symbols-outlined text-[22px] text-on-surface-variant"
                  aria-hidden="true"
                >
                  confirmation_number
                </span>
                <p className="font-body text-body-md text-on-surface-variant">
                  No bookings yet — browse upcoming events to reserve your seats.
                </p>
              </div>
              <Link
                to="/"
                className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary border-2 border-outline rounded-none px-4 py-2 shadow-[3px_3px_0px_#0F172A] transition-transform duration-state-change ease-state-change hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#0F172A]"
              >
                <span className="font-label text-label-md">Browse Events</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {bookings.map((b) => {
                const isConfirmed = b.status === 'CONFIRMED';
                const eventDateMs = b.event ? new Date(b.event.dateTime).getTime() : 0;
                const hasStarted = b.event ? eventDateMs <= nowMs : true;
                const canCancel = isConfirmed && !hasStarted;

                return (
                  <article
                    key={b.id}
                    className="bg-surface-container-lowest text-on-surface border-2 border-outline rounded-none p-6 shadow-[4px_4px_0px_#0F172A] grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
                  >
                    <div className="lg:col-span-5 flex items-start gap-4">
                      {b.event && (
                        <img
                          src={getCategoryPoster(b.event.category)}
                          alt={b.event.name}
                          className="w-20 h-20 object-cover border-2 border-outline shrink-0 shadow-[2px_2px_0px_#0F172A]"
                        />
                      )}
                      <div className="flex flex-col gap-2 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {isConfirmed ? (
                            <span className="inline-block bg-primary-container text-success border-2 border-outline px-2.5 py-0.5 font-label text-label-sm">
                              CONFIRMED
                            </span>
                          ) : (
                            <span className="inline-block bg-secondary-container text-bms-red border-2 border-outline px-2.5 py-0.5 font-label text-label-sm">
                              CANCELLED
                            </span>
                          )}
                          {b.event && (
                            <span className="bg-bms-red text-white px-2 py-0.5 font-label text-label-sm">
                              {b.event.eventCode}
                            </span>
                          )}
                        </div>

                        <h2 className="font-headline text-title-lg text-on-surface">
                          {b.event?.name ?? 'Event'}
                        </h2>

                        {b.event && (
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-on-surface-variant">
                            <span className="inline-flex items-center gap-1 font-body text-body-sm">
                              <span className="material-symbols-outlined text-[16px] text-bms-red" aria-hidden="true">
                                location_on
                              </span>
                              {b.event.venue}
                            </span>
                            <span className="inline-flex items-center gap-1 font-body text-body-sm tabular-nums">
                              <span className="material-symbols-outlined text-[16px] text-tertiary" aria-hidden="true">
                                calendar_today
                              </span>
                              {formatEventDateTime(b.event.dateTime)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="lg:col-span-4 grid grid-cols-3 gap-3 border-t-2 lg:border-t-0 lg:border-l-2 border-outline-variant pt-4 lg:pt-0 lg:pl-6">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-label text-label-sm text-on-surface-variant">
                          Tickets
                        </span>
                        <span className="font-headline text-title-md text-on-surface tabular-nums">
                          {b.tickets}
                        </span>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="font-label text-label-sm text-on-surface-variant">
                          Total Paid
                        </span>
                        <span className="font-headline text-title-md text-on-surface tabular-nums">
                          {formatCurrency(b.totalPrice)}
                        </span>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="font-label text-label-sm text-on-surface-variant">
                          Booked on
                        </span>
                        <span className="font-body text-body-sm text-on-surface tabular-nums">
                          {formatShortDate(b.bookedAt)}
                        </span>
                      </div>
                    </div>

                    <div className="lg:col-span-3 flex lg:justify-end">
                      {canCancel ? (
                        <button
                          type="button"
                          onClick={() => void handleCancel(b)}
                          disabled={cancellingId === b.id}
                          className="inline-flex items-center justify-center gap-1.5 bg-secondary text-on-secondary border-2 border-outline rounded-none px-4 py-2.5 shadow-[3px_3px_0px_#0F172A] transition-transform duration-state-change ease-state-change hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#0F172A] disabled:opacity-60 cursor-pointer"
                        >
                          <span className="font-label text-label-md">
                            {cancellingId === b.id ? 'Cancelling...' : 'Cancel Booking'}
                          </span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center justify-center bg-surface-container text-on-surface-variant border-2 border-outline-variant px-4 py-2 font-label text-label-sm">
                          {isConfirmed ? 'Event Started' : 'Cancelled'}
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => void fetchBookings(page - 1)}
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
                onClick={() => void fetchBookings(page + 1)}
                className="px-4 py-2 bg-surface-container-lowest border-2 border-outline font-label text-label-md shadow-[3px_3px_0px_#0F172A] disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </section>
      </main>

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
