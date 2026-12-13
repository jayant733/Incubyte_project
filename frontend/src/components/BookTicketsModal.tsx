import { useState } from 'react';
import { ApiClientError } from '../api/client';
import { bookEventTickets } from '../api/events';
import type { BookingItem, EventItem } from '../types/api';
import { formatCurrency, formatEventDateTime, getCategoryPoster } from '../utils/format';

interface BookTicketsModalProps {
  event: EventItem;
  onClose: () => void;
  onBooked: (booking: BookingItem, event: EventItem) => void;
}

export function BookTicketsModal({ event, onClose, onBooked }: BookTicketsModalProps) {
  const [tickets, setTickets] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalPrice = tickets * event.ticketPrice;

  async function handleConfirm() {
    setError(null);
    setIsSubmitting(true);
    try {
      const booking = await bookEventTickets(event.id, tickets);
      onBooked(booking, event);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Could not complete booking. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-inverse-surface/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <article className="bg-surface-container-lowest text-on-surface border-2 border-outline rounded-none p-6 sm:p-8 shadow-[6px_6px_0px_#0F172A] max-w-lg w-full flex flex-col gap-6">
        <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4 border-b-2 border-outline-variant pb-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <img
              src={getCategoryPoster(event.category)}
              alt={event.name}
              className="w-16 h-16 object-cover border-2 border-outline shrink-0 shadow-[2px_2px_0px_#0F172A]"
            />
            <div className="flex flex-col gap-1 min-w-0">
              <span className="inline-block self-start bg-bms-red text-white px-2 py-0.5 font-label text-label-sm">
                {event.eventCode}
              </span>
              <h3 id="book-modal-title" className="font-headline text-title-lg text-on-surface mt-0.5">
                {event.name}
              </h3>
              <p className="font-body text-body-sm text-on-surface-variant">
                {event.venue} · {formatEventDateTime(event.dateTime)}
              </p>
            </div>
          </div>
          <span className="font-headline text-title-lg text-on-surface tabular-nums sm:shrink-0">
            {formatCurrency(event.ticketPrice)} / ticket
          </span>
        </header>

        {error && (
          <div
            className="border-2 border-outline bg-error-container text-on-error-container p-3 flex items-start gap-2.5"
            role="alert"
          >
            <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
              error
            </span>
            <span className="font-body text-body-sm">{error}</span>
          </div>
        )}

        {/* Quantity Stepper */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-md text-on-surface">Ticket Quantity</span>
            <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
              Up to {event.seatsAvailable} seats available
            </span>
          </div>
          <div className="inline-flex items-center border-2 border-outline bg-surface-container-lowest">
            <button
              type="button"
              onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
              disabled={tickets <= 1 || isSubmitting}
              aria-label="Decrease ticket quantity"
              className="w-10 h-10 inline-flex items-center justify-center border-r-2 border-outline hover:bg-surface-container font-label text-label-lg disabled:opacity-40 cursor-pointer"
            >
              −
            </button>
            <span className="w-12 text-center font-headline text-title-md tabular-nums">
              {tickets}
            </span>
            <button
              type="button"
              onClick={() => setTickets((prev) => Math.min(event.seatsAvailable, prev + 1))}
              disabled={tickets >= event.seatsAvailable || isSubmitting}
              aria-label="Increase ticket quantity"
              className="w-10 h-10 inline-flex items-center justify-center border-l-2 border-outline hover:bg-surface-container font-label text-label-lg disabled:opacity-40 cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        {/* Live Total Price Box */}
        <div className="bg-primary-container text-on-primary-container border-2 border-outline p-4 flex items-center justify-between gap-4">
          <span className="font-label text-label-lg">Total</span>
          <span className="font-headline text-headline-md tabular-nums">
            {formatCurrency(totalPrice)}
          </span>
        </div>

        {/* Modal Actions */}
        <footer className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="inline-flex items-center justify-center bg-surface-container-lowest text-on-surface border-2 border-outline rounded-none px-5 py-3 shadow-[3px_3px_0px_#0F172A] transition-transform duration-state-change ease-state-change hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#0F172A] cursor-pointer"
          >
            <span className="font-label text-label-lg">Cancel</span>
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary border-2 border-outline rounded-none px-5 py-3 shadow-[4px_4px_0px_#0F172A] transition-transform duration-state-change ease-state-change hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#0F172A] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            <span className="font-label text-label-lg">
              {isSubmitting ? 'Booking...' : 'Confirm Booking'}
            </span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </footer>
      </article>
    </div>
  );
}
