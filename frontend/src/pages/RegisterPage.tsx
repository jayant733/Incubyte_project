import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiClientError } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNameError(null);
    setEmailError(null);
    setPasswordError(null);
    setSubmitError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    let hasError = false;

    if (trimmedName.length < 2) {
      setNameError('Enter your full name (at least 2 characters).');
      hasError = true;
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError('Enter a valid email address.');
      hasError = true;
    }

    if (password.length < 8) {
      setPasswordError('Use at least 8 characters for your password.');
      hasError = true;
    }

    if (hasError) return;

    setIsSubmitting(true);
    try {
      await register({ name: trimmedName, email: trimmedEmail, password });
      navigate('/', { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setSubmitError(err.message);
      } else {
        setSubmitError('Unable to reach the server. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-surface">
      {/* Top Navigation Bar */}
      <header className="w-full bg-surface-container-lowest border-b-2 border-outline">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tertiary"
          >
            <span
              className="inline-flex items-center justify-center w-9 h-9 bg-bms-red border-2 border-outline shadow-[2px_2px_0px_#0F172A]"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-[20px] text-white">
                confirmation_number
              </span>
            </span>
            <span className="font-headline text-title-lg text-on-surface">
              PVR INOX • EventPass
            </span>
          </Link>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline font-body text-body-sm text-on-surface-variant">
              Already have an account?
            </span>
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 bg-surface-container-lowest text-on-surface border-2 border-outline rounded-none px-4 py-2 shadow-[3px_3px_0px_#0F172A] transition-transform duration-state-change ease-state-change hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#0F172A]"
            >
              <span className="font-label text-label-md">Sign in</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Auth Content */}
      <main
        className="flex-1 flex items-center justify-center px-6 py-12 relative bg-cover bg-center"
        style={{
          backgroundImage:
            'linear-gradient(to bottom right, rgba(248, 250, 252, 0.90), rgba(224, 242, 254, 0.86)), url("/images/theatre-bg.jpg")',
        }}
      >
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Editorial Column */}
          <section className="lg:col-span-5 flex flex-col gap-6">
            <div className="flex flex-col items-start gap-2">
              <span className="inline-block bg-primary-container text-on-primary-container border-2 border-outline px-3 py-1 shadow-[3px_3px_0px_#0F172A] -rotate-2 font-label text-label-md">
                Free to join
              </span>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance mt-2">
                Reserve your{' '}
                <span className="inline-block bg-bms-red text-white border-2 border-outline px-2 py-0.5 rotate-1 shadow-[3px_3px_0px_#0F172A]">
                  front-row
                </span>{' '}
                seats in minutes.
              </h1>
            </div>

            <p className="font-body text-body-lg text-on-surface-variant text-pretty max-w-prose">
              Create your free EventPass account to book concerts, conferences, sports, and PVR
              INOX cinema events.
            </p>

            {/* BookMyShow-style Mini Poster Strip */}
            <div className="grid grid-cols-3 gap-3 max-w-sm">
              <div className="border-2 border-outline shadow-[3px_3px_0px_#0F172A] overflow-hidden bg-inverse-surface">
                <img
                  src="/images/poster-theatre.jpg"
                  alt="Cinema premieres"
                  className="w-full h-20 object-cover"
                />
                <div className="px-2 py-1 bg-bms-red text-white font-label text-[11px] text-center uppercase">
                  IMAX
                </div>
              </div>
              <div className="border-2 border-outline shadow-[3px_3px_0px_#0F172A] overflow-hidden bg-inverse-surface">
                <img
                  src="/images/poster-concert.jpg"
                  alt="Live concerts"
                  className="w-full h-20 object-cover"
                />
                <div className="px-2 py-1 bg-primary text-on-primary font-label text-[11px] text-center uppercase">
                  Concerts
                </div>
              </div>
              <div className="border-2 border-outline shadow-[3px_3px_0px_#0F172A] overflow-hidden bg-inverse-surface">
                <img
                  src="/images/poster-sports.jpg"
                  alt="Live sports"
                  className="w-full h-20 object-cover"
                />
                <div className="px-2 py-1 bg-inverse-surface text-white font-label text-[11px] text-center uppercase">
                  Sports
                </div>
              </div>
            </div>

            {/* Value Checklist */}
            <ul className="flex flex-col gap-3">
              <li className="flex items-center gap-3">
                <span
                  className="inline-flex items-center justify-center w-6 h-6 bg-primary border-2 border-outline shrink-0"
                  aria-hidden="true"
                >
                  <span className="material-symbols-outlined text-[16px] text-on-primary">
                    check
                  </span>
                </span>
                <span className="font-body text-body-md text-on-surface">
                  Real-time seat availability with instant confirmation
                </span>
              </li>
              <li className="flex items-center gap-3">
                <span
                  className="inline-flex items-center justify-center w-6 h-6 bg-primary border-2 border-outline shrink-0"
                  aria-hidden="true"
                >
                  <span className="material-symbols-outlined text-[16px] text-on-primary">
                    check
                  </span>
                </span>
                <span className="font-body text-body-md text-on-surface">
                  All your event tickets &amp; QR passes in My Bookings
                </span>
              </li>
              <li className="flex items-center gap-3">
                <span
                  className="inline-flex items-center justify-center w-6 h-6 bg-primary border-2 border-outline shrink-0"
                  aria-hidden="true"
                >
                  <span className="material-symbols-outlined text-[16px] text-on-primary">
                    check
                  </span>
                </span>
                <span className="font-body text-body-md text-on-surface">
                  Hassle-free cancellation before the event starts
                </span>
              </li>
            </ul>
          </section>

          {/* Right Register Form Card */}
          <section className="lg:col-span-7 flex justify-center lg:justify-end">
            <article className="bg-surface-container-lowest text-on-surface border-2 border-outline rounded-none p-8 md:p-10 shadow-[6px_6px_0px_#0F172A] max-w-md w-full flex flex-col gap-6">
              <header className="flex flex-col gap-1.5">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Create your account
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Start booking upcoming events — instant confirmation.
                </p>
              </header>

              {submitError && (
                <div
                  className="border-2 border-outline bg-error-container text-on-error-container p-4 flex items-start gap-3"
                  role="alert"
                  aria-live="polite"
                >
                  <span
                    className="material-symbols-outlined text-[20px] shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    error
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <p className="font-label text-label-md">Registration failed</p>
                    <p className="font-body text-body-sm">{submitError}</p>
                  </div>
                </div>
              )}

              <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
                {/* Name Input */}
                <label className="flex flex-col gap-1.5 w-full">
                  <span className="font-label text-label-md text-on-surface">Full name</span>
                  <div className="relative flex items-center">
                    <span
                      className="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-3.5 pointer-events-none"
                      aria-hidden="true"
                    >
                      person
                    </span>
                    <input
                      id="register-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aarav Sharma"
                      aria-invalid={Boolean(nameError)}
                      aria-describedby="register-name-error"
                      className="w-full bg-surface-container-lowest text-on-surface font-body text-body-md placeholder:text-on-surface-variant/60 border-2 border-outline rounded-none pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-tertiary focus:border-outline"
                    />
                  </div>
                  {nameError && (
                    <span
                      id="register-name-error"
                      role="alert"
                      className="font-body text-body-sm text-error"
                    >
                      {nameError}
                    </span>
                  )}
                </label>

                {/* Email Input */}
                <label className="flex flex-col gap-1.5 w-full">
                  <span className="font-label text-label-md text-on-surface">Email</span>
                  <div className="relative flex items-center">
                    <span
                      className="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-3.5 pointer-events-none"
                      aria-hidden="true"
                    >
                      mail
                    </span>
                    <input
                      id="register-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      aria-invalid={Boolean(emailError)}
                      aria-describedby="register-email-error"
                      className="w-full bg-surface-container-lowest text-on-surface font-body text-body-md placeholder:text-on-surface-variant/60 border-2 border-outline rounded-none pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-tertiary focus:border-outline"
                    />
                  </div>
                  {emailError && (
                    <span
                      id="register-email-error"
                      role="alert"
                      className="font-body text-body-sm text-error"
                    >
                      {emailError}
                    </span>
                  )}
                </label>

                {/* Password Input */}
                <div className="flex flex-col gap-1.5 w-full">
                  <label
                    htmlFor="register-password"
                    className="font-label text-label-md text-on-surface"
                  >
                    Password
                  </label>
                  <div className="relative flex items-center">
                    <span
                      className="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-3.5 pointer-events-none"
                      aria-hidden="true"
                    >
                      lock
                    </span>
                    <input
                      id="register-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      minLength={8}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      aria-invalid={Boolean(passwordError)}
                      aria-describedby="register-password-hint register-password-error"
                      className="w-full bg-surface-container-lowest text-on-surface font-body text-body-md placeholder:text-on-surface-variant/60 border-2 border-outline rounded-none pl-11 pr-12 py-3 focus:outline-none focus:ring-2 focus:ring-tertiary focus:border-outline"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 inline-flex items-center justify-center w-9 h-9 bg-surface-container-lowest text-on-surface hover:bg-surface-container rounded-none transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-tertiary cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                  <span id="register-password-hint" className="font-body text-body-sm text-on-surface-variant">
                    {password.length >= 8
                      ? 'Looks good — 8+ characters met.'
                      : 'Must be at least 8 characters.'}
                  </span>
                  {passwordError && (
                    <span
                      id="register-password-error"
                      role="alert"
                      className="font-body text-body-sm text-error"
                    >
                      {passwordError}
                    </span>
                  )}
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full inline-flex items-center justify-center gap-2 bg-primary text-on-primary border-2 border-outline rounded-none px-6 py-3.5 shadow-[4px_4px_0px_#0F172A] transition-transform duration-state-change ease-state-change hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#0F172A] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tertiary disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer mt-1"
                >
                  <span className="font-label text-label-lg">
                    {isSubmitting ? 'Creating account...' : 'Create account'}
                  </span>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </form>

              <footer className="pt-4 border-t-2 border-outline-variant flex items-center justify-between gap-2">
                <span className="font-body text-body-sm text-on-surface-variant">
                  Already have an account?
                </span>
                <Link
                  to="/login"
                  className="font-label text-label-md text-tertiary underline underline-offset-2 hover:text-on-surface"
                >
                  Sign in →
                </Link>
              </footer>
            </article>
          </section>
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="w-full border-t-2 border-outline-variant py-5 px-6">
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
