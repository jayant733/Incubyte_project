import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiClientError } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEmailError(null);
    setPasswordError(null);
    setSubmitError(null);

    const trimmedEmail = email.trim();
    let hasError = false;

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError('Enter a valid email address.');
      hasError = true;
    }

    if (!password) {
      setPasswordError('Enter your password to sign in.');
      hasError = true;
    }

    if (hasError) return;

    setIsSubmitting(true);
    try {
      await login({ email: trimmedEmail, password });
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
              New to EventPass?
            </span>
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 bg-surface-container-lowest text-on-surface border-2 border-outline rounded-none px-4 py-2 shadow-[3px_3px_0px_#0F172A] transition-transform duration-state-change ease-state-change hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#0F172A]"
            >
              <span className="font-label text-label-md">Create Account</span>
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Auth Content */}
      <main
        className="flex-1 flex items-center justify-center px-6 py-12 relative bg-cover bg-center"
        style={{
          backgroundImage:
            'linear-gradient(to bottom right, rgba(248, 250, 252, 0.90), rgba(255, 228, 230, 0.84)), url("/images/theatre-bg.jpg")',
        }}
      >
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Editorial Column */}
          <section className="lg:col-span-5 flex flex-col gap-6">
            <div className="flex flex-col items-start gap-2">
              <span className="inline-block bg-bms-red text-white border-2 border-outline px-3 py-1 shadow-[3px_3px_0px_#0F172A] -rotate-2 font-label text-label-md">
                Welcome back
              </span>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance mt-2">
                Book your next{' '}
                <span className="inline-block bg-primary-container text-on-primary-container border-2 border-outline px-2 py-0.5 -rotate-1 shadow-[3px_3px_0px_#0F172A]">
                  live show
                </span>{' '}
                in seconds.
              </h1>
            </div>

            <p className="font-body text-body-lg text-on-surface-variant text-pretty max-w-prose">
              Sign in to browse upcoming concerts, theatre, sports &amp; PVR INOX premieres, reserve
              seats, and manage your bookings.
            </p>

            {/* Dark Slate Live Ticket Stub Card with Theatre Backdrop */}
            <div
              className="relative overflow-hidden bg-inverse-surface text-inverse-on-surface border-2 border-outline p-6 shadow-[6px_6px_0px_#0F172A] flex flex-col gap-4 max-w-sm bg-cover bg-center"
              style={{
                backgroundImage:
                  'linear-gradient(to top, rgba(15, 23, 42, 0.94), rgba(15, 23, 42, 0.72)), url("/images/poster-theatre.jpg")',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full bg-bms-red inline-block animate-pulse"
                    aria-hidden="true"
                  />
                  <span className="font-label text-label-sm uppercase tracking-wider text-inverse-on-surface">
                    NOW BOOKING
                  </span>
                </div>
                <span className="bg-bms-red text-white px-2 py-0.5 font-label text-label-sm">
                  PVR INOX • IMAX
                </span>
              </div>
              <div className="py-3 text-center flex flex-col gap-1">
                <span className="font-label text-label-md text-inverse-primary uppercase tracking-wider">
                  FRIDAY PREMIERE
                </span>
                <span className="font-headline text-headline-lg-mobile text-inverse-on-surface">
                  Interstellar IMAX Laser
                </span>
              </div>
            </div>
          </section>

          {/* Right Login Form Card */}
          <section className="lg:col-span-7 flex justify-center lg:justify-end">
            <article className="bg-surface-container-lowest text-on-surface border-2 border-outline rounded-none p-8 md:p-10 shadow-[6px_6px_0px_#0F172A] max-w-md w-full flex flex-col gap-6">
              <header className="flex flex-col gap-1.5">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Sign in to your account
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Enter your email and password to access upcoming events.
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
                    <p className="font-label text-label-md">Sign in failed</p>
                    <p className="font-body text-body-sm">{submitError}</p>
                  </div>
                </div>
              )}

              <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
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
                      id="login-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      aria-invalid={Boolean(emailError)}
                      aria-describedby="login-email-error"
                      className="w-full bg-surface-container-lowest text-on-surface font-body text-body-md placeholder:text-on-surface-variant/60 border-2 border-outline rounded-none pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-tertiary focus:border-outline"
                    />
                  </div>
                  {emailError && (
                    <span
                      id="login-email-error"
                      role="alert"
                      className="font-body text-body-sm text-error"
                    >
                      {emailError}
                    </span>
                  )}
                </label>

                {/* Password Input */}
                <div className="flex flex-col gap-1.5 w-full">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="login-password"
                      className="font-label text-label-md text-on-surface"
                    >
                      Password
                    </label>
                  </div>
                  <div className="relative flex items-center">
                    <span
                      className="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-3.5 pointer-events-none"
                      aria-hidden="true"
                    >
                      lock
                    </span>
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      aria-invalid={Boolean(passwordError)}
                      aria-describedby="login-password-error"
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
                  {passwordError && (
                    <span
                      id="login-password-error"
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
                    {isSubmitting ? 'Signing in...' : 'Sign in'}
                  </span>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </form>

              <footer className="pt-4 border-t-2 border-outline-variant flex items-center justify-between gap-2">
                <span className="font-body text-body-sm text-on-surface-variant">
                  Don&apos;t have an account?
                </span>
                <Link
                  to="/register"
                  className="font-label text-label-md text-tertiary underline underline-offset-2 hover:text-on-surface"
                >
                  Create account →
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
