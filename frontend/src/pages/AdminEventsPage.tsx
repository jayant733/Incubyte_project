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
import { formatCurrency, formatEventDateTime, getCategoryPoster } from '../utils/format';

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
  dateTimeLocal: '2027-05-15T19:30',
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
      ticketPrice: ev.ticketPrice.toFixed(2),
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
        setFeedback(`Updated ${updated.name} (${updated.eventCode}).`);
        setEditingId(null);
        setForm(INITIAL_FORM);
      } else {
        const created = await createEvent(payload);
        setEvents((prev) => [created, ...prev]);
        setFeedback(`Created ${created.name} (${created.eventCode}).`);
        setForm(INITIAL_FORM);
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to save event.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAddSeats(ev: EventItem) {
    const raw = seatInputs[ev.id] ?? '25';
    const seats = Number(raw);
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Enter a whole number of at least 1 seat to add.');
      return;
    }
    setError(null);
    setFeedback(null);
    try {
      const updated = await addEventSeats(ev.id, seats);
      setEvents((prev) => prev.map((item) => (item.id === ev.id ? updated : item)));
      setFeedback(
        `Added ${seats} seats to ${updated.name} (${updated.seatsAvailable} total available).`
      );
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
      setFeedback(`Removed ${ev.name} (${ev.eventCode}).`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to delete event.');
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-surface">
      <Navbar />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col gap-8">
        {/* Page Header */}
        <section
          className="relative overflow-hidden border-2 border-outline shadow-[6px_6px_0px_#0F172A] p-6 sm:p-8 bg-cover bg-center flex flex-col items-start gap-3"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(15, 23, 42, 0.92), rgba(15, 23, 42, 0.68)), url("/images/theatre-bg.jpg")',
          }}
        >
          <span className="inline-block bg-bms-red text-white border-2 border-outline px-3 py-1 shadow-[3px_3px_0px_#0F172A] -rotate-2 font-label text-label-md">
            Admin Console
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-white text-balance">
            Manage{' '}
            <span className="inline-block bg-primary-container text-on-primary-container border-2 border-outline px-2.5 py-0.5 -rotate-1 shadow-[3px_3px_0px_#0F172A]">
              Events &amp; Seats
            </span>
          </h1>
          <p className="font-body text-body-lg text-slate-200 text-pretty max-w-prose">
            Create new events, update schedules or pricing, add extra seat capacity, and remove
            cancelled shows.
          </p>
        </section>

        {/* Action Feedback Banner */}
        {feedback && (
          <div
            className="bg-primary-container text-on-primary-container border-2 border-outline p-4 shadow-[4px_4px_0px_#0F172A] flex items-center gap-3"
            role="status"
            aria-live="polite"
          >
            <span className="material-symbols-outlined text-[20px] text-success shrink-0" aria-hidden="true">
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
            <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
              error
            </span>
            <span className="font-label text-label-md">{error}</span>
          </div>
        )}

        {/* Create / Edit Event Form Card */}
        <section aria-label="Create or edit event">
          <article className="bg-surface-container-lowest text-on-surface border-2 border-outline rounded-none p-6 sm:p-8 shadow-[6px_6px_0px_#0F172A] flex flex-col gap-6">
            <header className="flex items-center justify-between gap-4 border-b-2 border-outline-variant pb-4">
              <h2 className="font-headline text-headline-md text-on-surface">
                {editingId ? 'Edit Event' : 'Create New Event'}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="font-label text-label-md text-tertiary underline underline-offset-2 hover:text-on-surface cursor-pointer"
                >
                  Cancel editing
                </button>
              )}
            </header>

            <form
              onSubmit={handleFormSubmit}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
            >
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-on-surface">Event Code</span>
                <input
                  type="text"
                  required
                  value={form.eventCode}
                  onChange={(e) => setForm((f) => ({ ...f, eventCode: e.target.value }))}
                  placeholder="PVR-2027-01"
                  className="w-full bg-surface-container-lowest text-on-surface font-body text-body-sm placeholder:text-on-surface-variant/60 border-2 border-outline rounded-none px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-tertiary"
                />
              </label>

              <label className="sm:col-span-2 flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-on-surface">Event Name</span>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Neon Horizon Live"
                  className="w-full bg-surface-container-lowest text-on-surface font-body text-body-sm placeholder:text-on-surface-variant/60 border-2 border-outline rounded-none px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-tertiary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-on-surface">Category</span>
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="w-full bg-surface-container-lowest text-on-surface font-body text-body-sm border-2 border-outline rounded-none px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-tertiary"
                >
                  <option value="concert">Concert</option>
                  <option value="conference">Conference</option>
                  <option value="sports">Sports</option>
                  <option value="theatre">Theatre</option>
                </select>
              </label>

              <label className="sm:col-span-2 flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-on-surface">Venue</span>
                <input
                  type="text"
                  required
                  value={form.venue}
                  onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))}
                  placeholder="PVR INOX Icon, Mumbai"
                  className="w-full bg-surface-container-lowest text-on-surface font-body text-body-sm placeholder:text-on-surface-variant/60 border-2 border-outline rounded-none px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-tertiary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-on-surface">Date &amp; Time</span>
                <input
                  type="datetime-local"
                  required
                  value={form.dateTimeLocal}
                  onChange={(e) => setForm((f) => ({ ...f, dateTimeLocal: e.target.value }))}
                  className="w-full bg-surface-container-lowest text-on-surface font-body text-body-sm border-2 border-outline rounded-none px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-tertiary"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm text-on-surface">Price (₹)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.ticketPrice}
                    onChange={(e) => setForm((f) => ({ ...f, ticketPrice: e.target.value }))}
                    placeholder="75.00"
                    className="w-full bg-surface-container-lowest text-on-surface font-body text-body-sm tabular-nums placeholder:text-on-surface-variant/60 border-2 border-outline rounded-none px-2.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-tertiary"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm text-on-surface">Seats</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={form.seatsAvailable}
                    onChange={(e) => setForm((f) => ({ ...f, seatsAvailable: e.target.value }))}
                    placeholder="120"
                    className="w-full bg-surface-container-lowest text-on-surface font-body text-body-sm tabular-nums placeholder:text-on-surface-variant/60 border-2 border-outline rounded-none px-2.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-tertiary"
                  />
                </label>
              </div>

              <div className="sm:col-span-2 lg:col-span-4 flex justify-end pt-2 border-t-2 border-outline-variant">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary border-2 border-outline rounded-none px-6 py-3 shadow-[4px_4px_0px_#0F172A] transition-transform duration-state-change ease-state-change hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#0F172A] disabled:opacity-60 cursor-pointer"
                >
                  <span className="font-label text-label-lg">
                    {isSubmitting
                      ? 'Saving...'
                      : editingId
                        ? 'Save Changes'
                        : 'Create Event'}
                  </span>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </div>
            </form>
          </article>
        </section>

        {/* Upcoming Events Management List */}
        <section aria-label="Manage upcoming events" className="flex flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-headline text-headline-md text-on-surface tabular-nums">
              Upcoming Events ({events.length})
            </h2>
            <span className="font-body text-body-sm text-on-surface-variant">
              Add seats inline, edit schedule, or remove cancelled shows
            </span>
          </div>

          {isLoading ? (
            <div className="h-32 bg-surface-container-lowest border-2 border-outline animate-pulse" />
          ) : events.length === 0 ? (
            <div className="bg-surface-container-lowest border-2 border-outline p-8 text-center shadow-[4px_4px_0px_#0F172A]">
              <p className="font-headline text-title-lg text-on-surface">No upcoming events</p>
              <p className="font-body text-body-md text-on-surface-variant mt-1">
                Use the form above to publish your next event.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {events.map((ev) => (
                <article
                  key={ev.id}
                  className="bg-surface-container-lowest text-on-surface border-2 border-outline rounded-none p-5 sm:p-6 shadow-[4px_4px_0px_#0F172A] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <img
                      src={getCategoryPoster(ev.category)}
                      alt={ev.name}
                      className="w-16 h-16 object-cover border-2 border-outline shrink-0 shadow-[2px_2px_0px_#0F172A]"
                    />
                    <div className="flex flex-col gap-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="bg-bms-red text-white px-2.5 py-0.5 font-label text-label-sm">
                          {ev.eventCode}
                        </span>
                        <span className="bg-primary-container text-on-primary-container border-2 border-outline px-2.5 py-0.5 font-label text-label-sm uppercase">
                          {ev.category}
                        </span>
                        <span className="font-label text-label-md text-on-surface tabular-nums">
                          {formatCurrency(ev.ticketPrice)} · {ev.seatsAvailable} seats left
                        </span>
                      </div>
                      <h3 className="font-headline text-title-lg text-on-surface">{ev.name}</h3>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-on-surface-variant">
                        <span className="inline-flex items-center gap-1 font-body text-body-sm">
                          <span className="material-symbols-outlined text-[16px] text-bms-red" aria-hidden="true">
                            location_on
                          </span>
                          {ev.venue}
                        </span>
                        <span className="inline-flex items-center gap-1 font-body text-body-sm tabular-nums">
                          <span className="material-symbols-outlined text-[16px] text-tertiary" aria-hidden="true">
                            calendar_today
                          </span>
                          {formatEventDateTime(ev.dateTime)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <div className="inline-flex items-center">
                      <input
                        type="number"
                        min="1"
                        value={seatInputs[ev.id] ?? '25'}
                        aria-label={`Additional seats for ${ev.name}`}
                        onChange={(e) =>
                          setSeatInputs((prev) => ({ ...prev, [ev.id]: e.target.value }))
                        }
                        className="w-20 bg-surface-container-lowest text-on-surface font-body text-body-sm tabular-nums border-2 border-r-0 border-outline rounded-none px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-tertiary"
                      />
                      <button
                        type="button"
                        onClick={() => void handleAddSeats(ev)}
                        className="inline-flex items-center justify-center bg-primary-container text-on-primary-container border-2 border-outline rounded-none px-3.5 py-2 hover:bg-primary transition-colors duration-state-change cursor-pointer"
                      >
                        <span className="font-label text-label-md">Add Seats</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => startEdit(ev)}
                      className="inline-flex items-center justify-center bg-surface-container-lowest text-on-surface border-2 border-outline rounded-none px-4 py-2 shadow-[2px_2px_0px_#0F172A] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-transform duration-state-change cursor-pointer"
                    >
                      <span className="font-label text-label-md">Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDelete(ev)}
                      className="inline-flex items-center justify-center bg-secondary text-on-secondary border-2 border-outline rounded-none px-4 py-2 shadow-[2px_2px_0px_#0F172A] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-transform duration-state-change cursor-pointer"
                    >
                      <span className="font-label text-label-md">Delete</span>
                    </button>
                  </div>
                </article>
              ))}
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
