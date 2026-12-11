import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Leaf, Menu, X, User, LayoutDashboard, ClipboardList, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const { user, logout, resortSettings } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/about', label: 'About Us' },
    { to: '/accommodations', label: 'Rooms & Cottages' },
    { to: '/reserve', label: 'Book Now' },
    { to: '/contact', label: 'Contact' },
  ];

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const portalLink =
    user?.role === 'admin'
      ? { to: '/admin', label: 'Admin Dashboard', icon: LayoutDashboard }
      : user?.role === 'secretary'
      ? { to: '/secretary', label: 'Secretary Dashboard', icon: ClipboardList }
      : { to: '/dashboard', label: 'My Dashboard', icon: User };

  const PortalIcon = portalLink.icon;

  return (
    <header className="sticky top-0 z-40 border-b border-resort-sand/70 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-resort-darkgreen text-resort-cream">
            <Leaf className="h-5 w-5" />
          </span>
          <div>
            <span className="block font-serif text-xl font-bold tracking-wide text-resort-darkgreen">
              {resortSettings.resort_name || 'Carefree Cove Resort'}
            </span>
            <span className="block text-[10px] uppercase tracking-[0.2em] text-resort-softgreen font-semibold">
              Bacolod City • Negros Occidental
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-7">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `text-sm font-medium transition-colors ${
                  isActive ? 'text-resort-darkgreen font-semibold' : 'text-resort-muted hover:text-resort-darkgreen'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Link
                to={portalLink.to}
                className="inline-flex items-center gap-2 rounded-xl border border-resort-sand bg-resort-cream px-4 py-2 text-sm font-semibold text-resort-darkgreen transition hover:bg-resort-beige"
              >
                <PortalIcon className="h-4 w-4" />
                {portalLink.label}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-resort-muted transition hover:bg-resort-beige hover:text-resort-darkgreen"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-4 py-2 text-sm font-semibold text-resort-darkgreen transition hover:bg-resort-beige"
              >
                Sign In
              </Link>
              <Link to="/reserve" className="btn-primary py-2.5 px-5">
                Book Stay
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden rounded-xl p-2 text-resort-darkgreen hover:bg-resort-beige"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-resort-sand/70 bg-white px-4 py-4 space-y-2">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block rounded-xl px-4 py-2.5 text-sm font-medium ${
                  isActive ? 'bg-resort-beige text-resort-darkgreen font-semibold' : 'text-resort-muted'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="pt-2 border-t border-resort-sand/60 space-y-2">
            {user ? (
              <>
                <Link
                  to={portalLink.to}
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary w-full"
                >
                  {portalLink.label}
                </Link>
                <button type="button" onClick={handleLogout} className="btn-secondary w-full">
                  Logout
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary">
                  Sign In
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary">
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
