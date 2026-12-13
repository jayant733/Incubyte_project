import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="w-full bg-surface-container-lowest border-b-2 border-outline sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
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
          <div className="flex items-center gap-2">
            <span className="font-headline text-title-lg text-on-surface">
              PVR INOX • EventPass
            </span>
            <span className="hidden sm:inline-block bg-bms-red text-white px-1.5 py-0.5 border border-outline font-label text-[10px] uppercase tracking-wider">
              LIVE
            </span>
          </div>
        </Link>

        <nav aria-label="Primary navigation" className="flex flex-wrap items-center gap-2 sm:gap-3">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              isActive
                ? 'px-3 py-1.5 bg-primary-container text-on-primary-container border-b-2 border-outline font-label text-label-md'
                : 'px-3 py-1.5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-label text-label-md transition-colors duration-state-change'
            }
          >
            Upcoming Events
          </NavLink>
          <NavLink
            to="/my-bookings"
            className={({ isActive }) =>
              isActive
                ? 'px-3 py-1.5 bg-primary-container text-on-primary-container border-b-2 border-outline font-label text-label-md'
                : 'px-3 py-1.5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-label text-label-md transition-colors duration-state-change'
            }
          >
            My Bookings
          </NavLink>
          {isAdmin && (
            <NavLink
              to="/admin/events"
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-secondary-container text-on-secondary-container border-2 border-outline font-label text-label-sm shadow-[2px_2px_0px_#0F172A] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-transform duration-state-change"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                admin_panel_settings
              </span>
              <span>Admin Console</span>
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {user && (
            <div className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 bg-surface-container border-2 border-outline">
              <span
                className="material-symbols-outlined text-[16px] text-on-surface"
                aria-hidden="true"
              >
                person
              </span>
              <span className="font-label text-label-sm text-on-surface">{user.name}</span>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-1.5 bg-surface-container-lowest text-on-surface border-2 border-outline rounded-none px-3.5 py-1.5 shadow-[3px_3px_0px_#0F172A] transition-transform duration-state-change ease-state-change hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#0F172A] cursor-pointer"
          >
            <span className="font-label text-label-md">Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
