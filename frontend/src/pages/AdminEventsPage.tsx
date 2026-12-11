import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { ApiClientError } from '../api/client';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  getUpcomingEvents,
  updateEvent,
} from '../api/events';
import { Navbar } from '../components/Navbar';
import type { EventItem } from '../types/api';
import { formatCurrency, formatEventDateTime } from '../utils/format';

interface EventFormState {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTimeLocal: string;
  ticketPrice: string;
  seatsAvailable: string;
}

const INITIAL_FORM: EventFormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTimeLocal: '',
  ticketPrice: '',
  seatsAvailable: '',
};

function toDateTimeLocalValue(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AdminEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<EventFormState>(INITIAL_FORM);
  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await getUpcomingEvents(1, 50);
      setEvents(result.items);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load events.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  function startEdit(ev: EventItem) {
    setEditingId(ev.id);
    setForm({
      eventCode: ev.eventCode,
      name: ev.name,
      venue: ev.venue,
      category: ev.category,
      dateTimeLocal: toDateTimeLocalValue(ev.dateTime),
      ticketPrice: String(ev.ticketPrice),
      seatsAvailable: String(ev.seatsAvailable),
    });
    setError(null);
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setError(null);
  }

  async function handleFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const parsedDate = new Date(form.dateTimeLocal);
    if (Number.isNaN(parsedDate.getTime())) {
      setError('Please select a valid date and time.');
      return;
    }

    const payload = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category.trim().toLowerCase(),
      dateTime: parsedDate.toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    };

    setIsSubmitting(true);
    try {
      if (editingId) {
        const updated = await updateEvent(editingId, payload);
        setEvents((prev) => prev.map((ev) => (ev.id === editingId ? updated : ev)));
        setFeedback(`Updated event "${updated.name}" (${updated.eventCode}).`);
        setEditingId(null);
        setForm(INITIAL_FORM);
      } else {
        const created = await createEvent(payload);
        setEvents((prev) => [created, ...prev]);
        setFeedback(`Created event "${created.name}" (${created.eventCode}).`);
        setForm(INITIAL_FORM);
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to save event.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAddSeats(eventId: string) {
    const raw = seatInputs[eventId];
    const seats = Number(raw);
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Enter a whole number of at least 1 seat to add.');
      return;
    }
    setError(null);
    setFeedback(null);
    try {
      const updated = await addEventSeats(eventId, seats);
      setEvents((prev) => prev.map((ev) => (ev.id === eventId ? updated : ev)));
      setSeatInputs((prev) => ({ ...prev, [eventId]: '' }));
      setFeedback(`Added ${seats} seats to "${updated.name}". Now ${updated.seatsAvailable} available.`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to add seats.');
    }
  }

  async function handleDelete(ev: EventItem) {
    setError(null);
    setFeedback(null);
    try {
      await deleteEvent(ev.id);
      setEvents((prev) => prev.filter((item) => item.id !== ev.id));
      if (editingId === ev.id) cancelEdit();
      setFeedback(`Deleted event "${ev.name}".`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to delete event.');
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-surface">
      <Navbar />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col gap-10">
        {/* Header */}
        <section className="flex flex-col items-start gap-3">
          <span className="inline-block bg-secondary text-on-secondary border-2 border-outline px-3 py-1 shadow-[3px_3px_0px_#0F172A] -rotate-2 font-label text-label-md">
            Admin Console
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance">
            Manage{' '}
            <span className="inline-block bg-primary-container text-on-primary-container border-2 border-outline px-2.5 py-0.5 -rotate-1 shadow-[3px_3px_0px_#0F172A]">
              Events &amp; Seats
            </span>
          </h1>
        </section>

        {feedback && (
          <div
            className="bg-primary-container text-on-primary-container border-2 border-outline p-4 shadow-[4px_4px_0px_#0F172A] flex items-center gap-3"
            role="status"
          >
            <span className="material-symbols-outlined text-[20px] text-success" aria-hidden="true">
              check_circle
            </span>
            <span className="font-label text-label-md">{feedback}</span>
          </div>
        )}

        {error && (
          <div
            className="bg-error-container text-on-error-container border-2 border-outline p-4 shadow-[4px_4px_0px_#0F172A] flex items-center gap-3"
            role="alert"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              error
            </span>
            <span className="font-label text-label-md">{error}</span>
          </div>
        )}

        {/* Create / Edit Event Form */}
        <section className="bg-surface-container-lowest border-2 border-outline p-6 shadow-[6px_6px_0px_#0F172A] flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-on-surface">
              {editingId ? 'Edit Event' : 'Create New Event'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="font-label text-label-md text-tertiary underline underline-offset-2 cursor-pointer"
              >
                Cancel editing
              </button>
            )}
          </div>

          <form onSubmit={handleFormSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm">Event Code</span>
              <input
                type="text"
                required
                value={form.eventCode}
                onChange={(e) => setForm((f) => ({ ...f, eventCode: e.target.value }))}
                placeholder="PVR-2027-01"
                className="bg-surface-container-lowest border-2 border-outline px-3 py-2.5 font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-tertiary"
              />
            </label>

            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="font-label text-label-sm">Event Name</span>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Neon Horizon Live"
                className="bg-surface-container-lowest border-2 border-outline px-3 py-2.5 font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-tertiary"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm">Category</span>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="bg-surface-container-lowest border-2 border-outline px-3 py-2.5 font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-tertiary"
              >
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="font-label text-label-sm">Venue</span>
              <input
                type="text"
                required
                value={form.venue}
                onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))}
                placeholder="PVR INOX Icon, Mumbai"
                className="bg-surface-container-lowest border-2 border-outline px-3 py-2.5 font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-tertiary"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm">Date &amp; Time</span>
              <input
                type="datetime-local"
                required
                value={form.dateTimeLocal}
                onChange={(e) => setForm((f) => ({ ...f, dateTimeLocal: e.target.value }))}
                className="bg-surface-container-lowest border-2 border-outline px-3 py-2.5 font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-tertiary"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm">Price ($)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.ticketPrice}
                  onChange={(e) => setForm((f) => ({ ...f, ticketPrice: e.target.value }))}
                  placeholder="75.00"
                  className="bg-surface-container-lowest border-2 border-outline px-3 py-2.5 font-body text-body-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-tertiary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm">Seats</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={form.seatsAvailable}
                  onChange={(e) => setForm((f) => ({ ...f, seatsAvailable: e.target.value }))}
                  placeholder="120"
                  className="bg-surface-container-lowest border-2 border-outline px-3 py-2.5 font-body text-body-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-tertiary"
                />
              </label>
            </div>

            <div className="sm:col-span-2 lg:col-span-4 flex justify-end pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary border-2 border-outline px-6 py-3 shadow-[4px_4px_0px_#0F172A] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#0F172A] disabled:opacity-60 cursor-pointer"
              >
                <span className="font-label text-label-md">
                  {isSubmitting
                    ? 'Saving...'
                    : editingId
                      ? 'Update Event'
                      : 'Create Event'}
                </span>
              </button>
            </div>
          </form>
        </section>

        {/* Events Management List */}
        <section className="flex flex-col gap-4">
          <h2 className="font-headline text-headline-md text-on-surface">
            Upcoming Events ({events.length})
          </h2>

          {isLoading ? (
            <div className="h-32 bg-surface-container-lowest border-2 border-outline animate-pulse" />
          ) : events.length === 0 ? (
            <div className="bg-surface-container-lowest border-2 border-outline p-6 text-center">
              <p className="font-body text-body-md text-on-surface-variant">
                No upcoming events found. Create one above!
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {events.map((ev) => (
                <article
                  key={ev.id}
                  className="bg-surface-container-lowest border-2 border-outline p-5 shadow-[4px_4px_0px_#0F172A] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="bg-inverse-surface text-inverse-on-surface px-2 py-0.5 font-label text-label-sm">
                        {ev.eventCode}
                      </span>
                      <span className="bg-primary-container border-2 border-outline px-2 py-0.5 font-label text-label-sm uppercase">
                        {ev.category}
                      </span>
                      <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                        {formatCurrency(ev.ticketPrice)} · {ev.seatsAvailable} seats left
                      </span>
                    </div>
                    <h3 className="font-headline text-title-lg text-on-surface">{ev.name}</h3>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {ev.venue} · {formatEventDateTime(ev.dateTime)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center border-2 border-outline">
                      <input
                        type="number"
                        min="1"
                        placeholder="+Seats"
                        value={seatInputs[ev.id] ?? ''}
                        onChange={(e) =>
                          setSeatInputs((prev) => ({ ...prev, [ev.id]: e.target.value }))
                        }
                        className="w-20 px-2.5 py-2 font-body text-body-sm tabular-nums focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void handleAddSeats(ev.id)}
                        className="bg-primary-container border-l-2 border-outline px-3 py-2 font-label text-label-sm hover:bg-primary cursor-pointer"
                      >
                        Add Seats
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => startEdit(ev)}
                      className="bg-surface-container-lowest border-2 border-outline px-3.5 py-2 font-label text-label-sm shadow-[2px_2px_0px_#0F172A] hover:bg-surface-container cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(ev)}
                      className="bg-secondary text-on-secondary border-2 border-outline px-3.5 py-2 font-label text-label-sm shadow-[2px_2px_0px_#0F172A] cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="w-full border-t-2 border-outline-variant py-5 px-6 bg-surface-container-lowest">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <span className="font-body text-body-sm text-on-surface-variant">
            © 2026 PVR INOX EventPass. Fast, verified seat reservations.
          </span>
        </div>
      </footer>
    </div>
  );
}
