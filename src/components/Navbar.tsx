import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BookOpen, LogOut, Menu, Shield, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/explore', label: 'Explore Books' },
  { to: '/donate', label: 'Donate' },
  { to: '/exchange', label: 'Exchange' },
  { to: '/about', label: 'About Us' },
];

export function Navbar() {
  const { user, isAdmin, unreadNotificationsCount, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      setMobileOpen(false);
      showToast('Signed out of Pustaka.', 'info');
      navigate('/');
    } catch {
      showToast('Could not sign out. Please try again.', 'error');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#14100B]/68 backdrop-blur-md border-b border-[#E8DCC7]/15">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="inline-flex items-center gap-2.5 text-[#A7C9B0] whitespace-nowrap shrink-0"
        >
          <BookOpen className="h-5 w-5 text-[#D99A63]" aria-hidden="true" />
          <span className="font-editorial text-xl font-bold tracking-tight text-[#F7F4EB]">
            Pustaka
          </span>
        </Link>

        {/* Zone 2: Primary navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  isActive
                    ? 'text-[#F7F4EB] border-[#D99A63]'
                    : 'text-[#E8DCC7]/75 border-transparent hover:text-[#F7F4EB]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Auth / Dashboard actions */}
        <div className="hidden md:flex items-center gap-4 shrink-0">
          {user ? (
            <>
              <NavLink
                to="/dashboard"
                className={({ isActive }) =>
                  `text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isActive ? 'text-[#D99A63]' : 'text-[#F7F4EB] hover:text-[#D99A63]'
                  }`
                }
              >
                Dashboard{unreadNotificationsCount > 0 ? ` (${unreadNotificationsCount})` : ''}
              </NavLink>
              {isAdmin && (
                <NavLink
                  to="/admin"
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                      isActive ? 'text-[#D99A63]' : 'text-[#E8DCC7]/80 hover:text-[#F7F4EB]'
                    }`
                  }
                >
                  <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                  Admin
                </NavLink>
              )}
              <Link
                to="/dashboard?tab=profile"
                className="text-sm font-medium text-[#E8DCC7]/80 hover:text-[#F7F4EB] whitespace-nowrap shrink-0 transition-colors"
              >
                Profile
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-[12px] border border-[#E8DCC7]/45 bg-[#16120D]/45 px-3.5 py-2 text-sm font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63] transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/auth?mode=login"
                className="text-sm font-medium text-[#E8DCC7] hover:text-[#F7F4EB] transition-colors whitespace-nowrap shrink-0"
              >
                Login
              </Link>
              <Link
                to="/auth?mode=register"
                className="rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-4 py-2 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B] transition-colors whitespace-nowrap shrink-0"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="md:hidden inline-flex items-center justify-center h-11 w-11 rounded-[12px] text-[#F7F4EB] hover:bg-white/10 transition-colors"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile menu drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E8DCC7]/15 bg-[#14100B]/92 backdrop-blur-lg px-4 py-4 space-y-1">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block rounded-[12px] px-4 py-3 text-base font-medium transition-colors ${
                  isActive
                    ? 'bg-white/10 text-[#D99A63] border border-[#E8DCC7]/20'
                    : 'text-[#F7F4EB] hover:bg-white/5'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}

          <div className="pt-3 mt-3 border-t border-[#E8DCC7]/15 space-y-2">
            {user ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-[12px] bg-[#D99A63] px-4 py-3 text-base font-semibold text-[#16120D]"
                >
                  <span>Dashboard</span>
                  {unreadNotificationsCount > 0 && (
                    <span className="text-xs opacity-90">{unreadNotificationsCount} unread</span>
                  )}
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-[12px] bg-white/10 border border-[#E8DCC7]/20 px-4 py-3 text-base font-medium text-[#F7F4EB]"
                  >
                    <Shield className="h-4 w-4 text-[#D99A63]" aria-hidden="true" />
                    Admin Dashboard
                  </Link>
                )}
                <Link
                  to="/dashboard?tab=profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-[12px] px-4 py-3 text-base font-medium text-[#F7F4EB] hover:bg-white/5"
                >
                  <UserIcon className="h-4 w-4 text-[#A7C9B0]" aria-hidden="true" />
                  Profile
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 rounded-[12px] border border-[#F29B92]/35 bg-[#4A1C18]/50 px-4 py-3 text-base font-medium text-[#F29B92]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Logout
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <Link
                  to="/auth?mode=login"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center rounded-[12px] border border-[#E8DCC7]/45 px-4 py-3 text-sm font-medium text-[#F7F4EB]"
                >
                  Login
                </Link>
                <Link
                  to="/auth?mode=register"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center rounded-[12px] bg-[#D99A63] px-4 py-3 text-sm font-semibold text-[#16120D]"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
