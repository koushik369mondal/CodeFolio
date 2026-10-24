import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BrandLogo from './ui/BrandLogo';
import { ArrowUpRight } from 'lucide-react';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header
      className={`sticky top-0 z-50 transition-[backdrop-filter,background,border-color] duration-300 ${
        scrolled
          ? 'bg-background/80 backdrop-blur-md border-b border-card-edge'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-6xl mx-auto px-6 sm:px-12">
        <div className="flex items-center justify-between h-16">
          {/* Brand & Desktop Navigation */}
          <div className="flex items-center gap-8">
            <NavLink to="/overview" className="flex items-center">
              <BrandLogo size="md" />
            </NavLink>

            {isAuthenticated && (
              <nav className="hidden md:flex items-center gap-1.5">
                {[
                  { to: '/overview', label: 'Overview' },
                  { to: '/practice', label: 'Practice' },
                  { to: '/review', label: 'Review' },
                  { to: '/profile', label: 'Profile' },
                ].map(({ to, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) =>
                      `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'text-foreground bg-white/[0.06] border border-card-edge'
                          : 'text-muted hover:text-foreground hover:bg-white/[0.03]'
                      }`
                    }
                  >
                    {label}
                  </NavLink>
                ))}
              </nav>
            )}
          </div>

          {/* Right Action Area */}
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <NavLink
                  to="/profile"
                  className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-card-edge bg-white/[0.02] hover:bg-white/[0.05] transition-colors"
                >
                  <span className="text-xs text-muted max-w-[140px] truncate">
                    {user?.name || user?.email}
                  </span>
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-xs text-muted hover:text-foreground px-3 py-1.5 rounded-md transition-colors cursor-pointer"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <NavLink
                  to="/login"
                  className="text-sm font-medium text-muted hover:text-foreground px-3 py-1.5 transition-colors"
                >
                  Log in
                </NavLink>
                <NavLink
                  to="/signup"
                  className="btn-primary inline-flex h-9 items-center gap-1.5 px-4 text-xs font-medium"
                >
                  Get started <ArrowUpRight className="size-3.5 -mr-0.5" aria-hidden="true" />
                </NavLink>
              </>
            )}
          </div>
        </div>

        {/* Mobile Navigation */}
        {isAuthenticated && (
          <nav className="flex md:hidden border-t border-card-edge py-2 gap-1 overflow-x-auto">
            {[
              { to: '/overview', label: 'Overview' },
              { to: '/practice', label: 'Practice' },
              { to: '/review', label: 'Review' },
              { to: '/profile', label: 'Profile' },
            ].map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'text-foreground bg-white/[0.08] border border-card-edge'
                      : 'text-muted hover:text-foreground'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
};

export default Navbar;