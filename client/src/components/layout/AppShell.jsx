import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { fetchProfileAnalytics, fetchRevisionQueue } from '../../api/analytics';
import InstallAppBanner from './InstallAppBanner';
import ProblemForm from '../ProblemForm';
import CommandPalette from '../ui/CommandPalette';
import PlatformOnboardingModal from '../onboarding/PlatformOnboardingModal';
import BrandLogo from '../ui/BrandLogo';
import ThemeToggle from '../ui/ThemeToggle';
import {
  LayoutDashboard,
  Code2,
  RotateCcw,
  User,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Flame,
  Search,
  Plus,
  Globe,
  X,
  BarChart3,
  Settings,
  Terminal,
  BookOpen,
  Menu,
  Trophy,
} from 'lucide-react';
import { scrollToTop } from '../common/SmoothScroll';

/**
 * Active route resolver supporting grouped secondary sections cleanly.
 */
export const checkIsActive = (to, location) => {
  const p = location.pathname;

  if (to === '/overview') return p === '/overview' || p === '/dashboard' || p === '/';
  if (to === '/compiler') return p === '/compiler' || p.startsWith('/compiler/');
  if (to === '/problems') {
    return p === '/problems' || p.startsWith('/problems/') || p === '/practice' || p.startsWith('/practice/');
  }
  if (to === '/sheets') {
    return (
      p === '/sheets' ||
      p.startsWith('/sheets/') ||
      p === '/patterns' ||
      p.startsWith('/patterns/') ||
      p === '/daily-practice' ||
      p === '/tracker'
    );
  }
  if (to === '/review') return p === '/review' || p === '/revision';
  if (to === '/analytics') return p === '/analytics' || p === '/skills';
  if (to === '/leaderboard') return p === '/leaderboard';
  return false;
};

/* ── Simplified Core Navigation (7 Essential Items) ─────────────────── */
export const NAV_ITEMS = [
  { to: '/overview', label: 'Overview', Icon: LayoutDashboard },
  { to: '/compiler', label: 'Compiler', Icon: Terminal },
  { to: '/problems', label: 'Problems', Icon: Code2 },
  { to: '/sheets', label: 'Sheets', Icon: BookOpen },
  { to: '/review', label: 'Review', Icon: RotateCcw, hasBadge: true },
  { to: '/analytics', label: 'Analytics', Icon: BarChart3 },
  { to: '/leaderboard', label: 'Leaderboard', Icon: Trophy },
];

export const MOBILE_NAV_LINKS = [
  { to: '/overview', label: 'Overview', Icon: LayoutDashboard },
  { to: '/problems', label: 'Problems', Icon: Code2 },
  { to: '/sheets', label: 'Sheets', Icon: BookOpen },
  { to: '/review', label: 'Review', Icon: RotateCcw, hasBadge: true },
  { to: '/analytics', label: 'Analytics', Icon: BarChart3 },
];

const formatSlugTitle = (slug) =>
  (slug || '')
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

/* ── Anchored Profile Dropdown Menu ──────────────────────────────────── */
const ProfileMenu = ({ user, initials, onLogout }) => {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const location = useLocation();

  // Close on route change
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  // Close on click outside or Escape
  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open account menu"
        className="flex items-center gap-1 p-0.5 rounded-full hover:bg-surface-2 transition-colors cursor-pointer"
      >
        {user?.avatar ? (
          <img
            src={user.avatar}
            alt={user.name || 'Account'}
            className="w-7 h-7 rounded-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-7 h-7 rounded-full bg-accent/12 flex items-center justify-center text-[11px] font-semibold text-accent">
            {initials}
          </div>
        )}
        <ChevronDown
          className={`hidden sm:block w-3 h-3 text-muted transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 z-[100] w-60 max-w-[calc(100vw-1.5rem)] rounded-xl bg-[#FFFFFF] dark:bg-[#202520] border border-[#EEEEEE] dark:border-[#303630] py-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.12)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.6)] opacity-100"
          style={{ backdropFilter: 'none', WebkitBackdropFilter: 'none' }}
        >
          {/* User Identity */}
          <div className="px-3.5 py-2.5 border-b border-[#EEEEEE] dark:border-[#303630]">
            <p className="text-[13px] font-semibold text-text truncate">{user?.name || 'Developer'}</p>
            <p className="text-xs text-text-secondary truncate mt-0.5">{user?.email}</p>
          </div>

          {/* Primary Account & Secondary Routes */}
          <div className="py-1.5 px-1.5 space-y-0.5">
            <NavLink
              to="/profile"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-text hover:text-accent hover:bg-[#F8FAF9] dark:hover:bg-[#282E29] transition-colors"
            >
              <User className="w-4 h-4 shrink-0 text-text-secondary" />
              <span>Profile</span>
            </NavLink>
            <NavLink
              to="/platforms"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-text hover:text-accent hover:bg-[#F8FAF9] dark:hover:bg-[#282E29] transition-colors"
            >
              <Globe className="w-4 h-4 shrink-0 text-text-secondary" />
              <span>Platforms</span>
            </NavLink>
            <NavLink
              to="/settings"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-text hover:text-accent hover:bg-[#F8FAF9] dark:hover:bg-[#282E29] transition-colors"
            >
              <Settings className="w-4 h-4 shrink-0 text-text-secondary" />
              <span>Settings</span>
            </NavLink>
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[13px] font-medium text-text">
              <span>Theme</span>
              <ThemeToggle showLabel />
            </div>
          </div>

          {/* Sign Out */}
          <div className="border-t border-[#EEEEEE] dark:border-[#303630] mt-1 pt-1.5 px-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="flex items-center gap-2.5 w-full px-2.5 py-2 rounded-lg text-[13px] font-medium text-danger hover:bg-danger/10 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/* ── Compact Sidebar ─────────────────────────────────────────────────── */
const SidebarContent = ({
  collapsed = false,
  onToggle,
  onNavigate,
  streak,
  revisionCount,
  isMobileDrawer = false,
}) => {
  const location = useLocation();

  return (
    <aside
      className={`
        flex flex-col h-full bg-sidebar border-r border-line
        transition-[width] duration-200 ease-out select-none
        ${isMobileDrawer ? 'w-[248px]' : collapsed ? 'w-[60px] overflow-visible' : 'w-[208px] overflow-hidden'}
      `}
    >
      {/* Brand */}
      <div className={`flex items-center h-[52px] px-3.5 shrink-0 ${collapsed ? 'justify-center px-0' : ''}`}>
        <NavLink to="/overview" onClick={onNavigate} className="flex items-center min-w-0">
          <BrandLogo size="sm" showText={!collapsed} />
        </NavLink>
        {isMobileDrawer ? (
          <button
            type="button"
            onClick={onNavigate}
            className="ml-auto p-1.5 rounded-lg text-muted hover:text-text hover:bg-surface-2 transition-colors cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        ) : !collapsed ? (
          <button
            type="button"
            onClick={onToggle}
            className="ml-auto p-1 rounded-md text-muted hover:text-text hover:bg-surface-2 transition-colors cursor-pointer"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        ) : null}
      </div>

      {/* Essential Navigation Items */}
      <nav
        aria-label="Primary Navigation"
        className={`flex-1 px-2.5 py-3 space-y-1 ${collapsed ? 'overflow-visible px-2' : 'overflow-y-auto custom-scrollbar'}`}
      >
        {collapsed && !isMobileDrawer && (
          <button
            type="button"
            onClick={onToggle}
            className="group relative w-full flex items-center justify-center p-2 mb-2 rounded-lg text-muted hover:text-text hover:bg-surface-2 transition-colors cursor-pointer"
            aria-label="Expand sidebar"
          >
            <ChevronRight className="w-4 h-4" />
            <span className="pointer-events-none absolute left-full ml-3 px-2.5 py-1 rounded-lg bg-card border border-line text-text text-xs font-medium whitespace-nowrap opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 z-50 shadow-sm">
              Expand
            </span>
          </button>
        )}

        {NAV_ITEMS.map(({ to, label, Icon: NavIcon, hasBadge }) => {
          const badge = hasBadge ? revisionCount : 0;
          const active = checkIsActive(to, location);

          return (
            <NavLink
              key={to}
              to={to}
              onClick={onNavigate}
              className={`
                group relative flex items-center gap-2.5 rounded-lg text-[13.5px]
                transition-colors duration-150 select-none
                ${collapsed ? 'justify-center p-2' : 'px-3 py-2'}
                ${active
                  ? 'bg-accent/[0.09] text-accent font-medium'
                  : 'text-text-secondary hover:text-text hover:bg-surface-2 font-normal'
                }
              `}
            >
              <NavIcon
                className={`w-[16px] h-[16px] shrink-0 stroke-[1.75] ${
                  active ? 'text-accent' : 'text-muted group-hover:text-text-secondary'
                }`}
              />

              {!collapsed ? (
                <>
                  <span className="truncate flex-1">{label}</span>
                  {hasBadge && badge > 0 && (
                    <span className="text-[11px] font-medium text-accent tabular-nums">
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                </>
              ) : (
                <>
                  {hasBadge && badge > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-accent" />
                  )}
                  <span className="pointer-events-none absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-card border border-line text-text text-xs font-medium whitespace-nowrap opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 z-50 shadow-sm flex items-center gap-2">
                    <span>{label}</span>
                    {hasBadge && badge > 0 && <span className="text-accent tabular-nums">{badge}</span>}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Compact Streak Strip at Bottom */}
      <div className={`shrink-0 p-2.5 ${collapsed ? 'flex justify-center' : ''}`}>
        {!collapsed ? (
          <NavLink
            to="/tracker"
            onClick={onNavigate}
            className="flex items-center justify-between px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface-3 transition-colors"
            title="Open Daily Tracker"
          >
            <span className="flex items-center gap-2 text-xs text-text-secondary">
              <Flame className="w-3.5 h-3.5 text-accent" />
              <span>Streak</span>
            </span>
            <span className="text-xs font-semibold text-text tabular-nums">
              {streak != null && streak > 0 ? `${streak}d` : '0d'}
            </span>
          </NavLink>
        ) : (
          <NavLink
            to="/tracker"
            className="group relative w-9 h-9 rounded-lg bg-surface-2 flex items-center justify-center text-accent hover:bg-surface-3 transition-colors"
            aria-label="Practice streak"
          >
            <Flame className="w-4 h-4" />
            <span className="pointer-events-none absolute left-full ml-3 px-2.5 py-1 rounded-lg bg-card border border-line text-text text-xs font-medium whitespace-nowrap opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 z-50 shadow-sm">
              {streak != null && streak > 0 ? `${streak} day streak` : '0 day streak'}
            </span>
          </NavLink>
        )}
      </div>
    </aside>
  );
};

/* ── AppShell ────────────────────────────────────────────────────────── */
const AppShell = ({ children }) => {
  const { isAuthenticated, user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [streak, setStreak] = useState(null);
  const [revisionCount, setRevisionCount] = useState(0);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const refreshSidebarMetrics = () => {
    fetchProfileAnalytics()
      .then((res) => {
        if (res?.data?.currentStreak !== undefined) setStreak(res.data.currentStreak);
      })
      .catch(() => {});

    fetchRevisionQueue()
      .then((res) => {
        if (Array.isArray(res?.data)) setRevisionCount(res.data.length);
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (isAuthenticated) refreshSidebarMetrics();
  }, [isAuthenticated]);

  useEffect(() => {
    const handleUpdate = () => refreshSidebarMetrics();
    window.addEventListener('problem-created', handleUpdate);
    window.addEventListener('pattern-progress-updated', handleUpdate);
    return () => {
      window.removeEventListener('problem-created', handleUpdate);
      window.removeEventListener('pattern-progress-updated', handleUpdate);
    };
  }, []);

  useEffect(() => {
    const handleOpenQuickAdd = () => setIsQuickAddOpen(true);
    window.addEventListener('open-quick-add', handleOpenQuickAdd);
    return () => window.removeEventListener('open-quick-add', handleOpenQuickAdd);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  const initials = useMemo(() => {
    if (user?.name) return user.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    return (user?.email?.[0] ?? 'U').toUpperCase();
  }, [user]);

  const breadcrumbs = useMemo(() => {
    const p = location.pathname;
    if (p === '/sheets') return [{ label: 'Sheets', to: '/sheets' }];
    if (p === '/sheets/dsa-pattern-sheet' || p === '/patterns') {
      return [{ label: 'Sheets', to: '/sheets' }, { label: 'DSA Pattern Sheet', to: '/sheets/dsa-pattern-sheet' }];
    }
    if (p.startsWith('/patterns/')) {
      const slug = p.replace('/patterns/', '').split('/')[0];
      return [
        { label: 'Sheets', to: '/sheets' },
        { label: 'DSA Pattern Sheet', to: '/sheets/dsa-pattern-sheet' },
        { label: formatSlugTitle(slug), to: p },
      ];
    }
    if (p.startsWith('/sheets/')) {
      const slug = p.replace('/sheets/', '').split('/')[0];
      return [{ label: 'Sheets', to: '/sheets' }, { label: formatSlugTitle(slug), to: p }];
    }
    if (p === '/daily-practice') return [{ label: 'Sheets', to: '/sheets' }, { label: 'Daily Practice', to: '/daily-practice' }];
    if (p === '/tracker') return [{ label: 'Sheets', to: '/sheets' }, { label: 'Daily Tracker', to: '/tracker' }];
    if (p.startsWith('/compiler')) return [{ label: 'Compiler', to: '/compiler' }];
    if (p.startsWith('/overview') || p.startsWith('/dashboard') || p === '/') return [{ label: 'Overview', to: '/overview' }];
    if (p.startsWith('/problems/') || p.startsWith('/practice/')) return [{ label: 'Problems', to: '/problems' }, { label: 'Details', to: p }];
    if (p.startsWith('/problems') || p.startsWith('/practice')) return [{ label: 'Problems', to: '/problems' }];
    if (p.startsWith('/review') || p.startsWith('/revision')) return [{ label: 'Review', to: '/review' }];
    if (p === '/skills') return [{ label: 'Analytics', to: '/analytics' }, { label: 'Skills', to: '/skills' }];
    if (p.startsWith('/analytics')) return [{ label: 'Analytics', to: '/analytics' }];
    if (p.startsWith('/leaderboard')) return [{ label: 'Leaderboard', to: '/leaderboard' }];
    if (p.startsWith('/platforms')) return [{ label: 'Platforms', to: '/platforms' }];
    if (p.startsWith('/settings')) return [{ label: 'Settings', to: '/settings' }];
    if (p.startsWith('/profile')) return [{ label: 'Profile', to: '/profile' }];
    return [{ label: 'Overview', to: '/overview' }];
  }, [location.pathname]);

  useEffect(() => {
    const p = location.pathname;
    const base = ' · CodeFolio';
    if (p === '/sheets') document.title = `Sheets${base}`;
    else if (p === '/patterns' || p === '/sheets/dsa-pattern-sheet') document.title = `DSA Pattern Sheet${base}`;
    else if (p.startsWith('/patterns/')) document.title = `${formatSlugTitle(p.replace('/patterns/', '').split('/')[0])}${base}`;
    else if (p === '/tracker') document.title = `Daily Tracker${base}`;
    else if (p === '/daily-practice') document.title = `Daily Practice${base}`;
    else if (p.startsWith('/overview') || p.startsWith('/dashboard')) document.title = `Overview${base}`;
    else if (p === '/practice' || p === '/problems') document.title = `Problems${base}`;
    else if (p.startsWith('/review') || p.startsWith('/revision')) {
      document.title = revisionCount > 0 ? `(${revisionCount}) Review${base}` : `Review${base}`;
    } else if (p.startsWith('/skills')) document.title = `Skills${base}`;
    else if (p.startsWith('/analytics')) document.title = `Analytics${base}`;
    else if (p.startsWith('/leaderboard')) document.title = `Leaderboard${base}`;
    else if (p.startsWith('/platforms')) document.title = `Platforms${base}`;
    else if (p.startsWith('/settings')) document.title = `Settings${base}`;
    else if (p.startsWith('/profile')) document.title = `Profile${base}`;

    if (!location.hash) scrollToTop(true);
  }, [location.pathname, location.hash, revisionCount]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const isInputActive = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }
      const hasLocalSearch =
        location.pathname === '/practice' ||
        location.pathname === '/problems' ||
        location.pathname === '/patterns' ||
        location.pathname === '/sheets/dsa-pattern-sheet';
      if (e.key === '/' && !isInputActive && !isQuickAddOpen && !isCommandPaletteOpen && !hasLocalSearch) {
        e.preventDefault();
        setIsCommandPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isQuickAddOpen, isCommandPaletteOpen, location.pathname]);

  if (!isAuthenticated) {
    return <div className="min-h-dvh flex flex-col text-text bg-bg">{children}</div>;
  }

  const isCompiler = location.pathname.startsWith('/compiler');

  return (
    <div className={`flex text-text bg-bg ${isCompiler ? 'h-dvh max-h-dvh overflow-hidden' : 'min-h-dvh'}`}>
      {/* Desktop Sidebar */}
      <div className={`hidden lg:flex shrink-0 z-20 ${isCompiler ? 'h-full overflow-hidden' : 'h-screen sticky top-0'}`}>
        <SidebarContent
          collapsed={collapsed}
          onToggle={toggleCollapsed}
          streak={streak}
          revisionCount={revisionCount}
        />
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen &&
        createPortal(
          <div className="fixed inset-0 z-[70] lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 h-full shadow-xl">
              <SidebarContent
                isMobileDrawer
                onNavigate={() => setMobileMenuOpen(false)}
                streak={streak}
                revisionCount={revisionCount}
              />
            </div>
          </div>,
          document.body
        )}

      {/* Main Content Shell */}
      <div className={`flex-1 flex flex-col min-w-0 ${isCompiler ? 'h-full overflow-hidden' : ''}`}>
        {/* Minimal Header (solid opaque, z-50 & overflow-visible so dropdown floats above page content) */}
        <header className="sticky top-0 z-50 overflow-visible flex items-center justify-between gap-3 h-[52px] px-4 sm:px-8 border-b border-line bg-[#FFFFFF] dark:bg-[#111311] shrink-0">
          {/* Left: Mobile Menu + Breadcrumbs */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden flex items-center justify-center w-8 h-8 rounded-lg text-text-secondary hover:text-text hover:bg-surface-2 transition-colors cursor-pointer shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] min-w-0">
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <React.Fragment key={`${crumb.to}-${idx}`}>
                    {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-muted shrink-0 hidden sm:inline" />}
                    {isLast ? (
                      <span className="font-medium text-text truncate">{crumb.label}</span>
                    ) : (
                      <NavLink
                        to={crumb.to}
                        className="text-text-secondary hover:text-text transition-colors truncate hidden sm:inline"
                      >
                        {crumb.label}
                      </NavLink>
                    )}
                  </React.Fragment>
                );
              })}
            </nav>
          </div>

          {/* Right: Compact Search, Theme Toggle, New Problem, Anchored Profile Dropdown */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsCommandPaletteOpen(true)}
              className="hidden md:flex items-center gap-2 h-8 px-2.5 w-48 lg:w-56 rounded-lg bg-surface-2 hover:bg-surface-3 text-muted hover:text-text-secondary transition-colors text-xs cursor-pointer"
              title="Search problems and sheets (⌘K)"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="flex-1 text-left truncate">Search…</span>
              <kbd className="text-[10px] font-mono text-muted">⌘K</kbd>
            </button>

            <button
              type="button"
              onClick={() => setIsCommandPaletteOpen(true)}
              className="md:hidden flex items-center justify-center w-8 h-8 rounded-lg text-text-secondary hover:text-text hover:bg-surface-2 cursor-pointer"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>

            <ThemeToggle />

            <button
              type="button"
              onClick={() => setIsQuickAddOpen(true)}
              className="btn-primary !h-8 !min-h-0 px-2.5 sm:px-3 text-xs"
              aria-label="New problem"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New</span>
            </button>

            <ProfileMenu user={user} initials={initials} onLogout={handleLogout} />
          </div>
        </header>

        {/* Main Workspace Canvas (generous horizontal focus) */}
        {isCompiler ? (
          <main id="main-content" tabIndex={-1} className="flex-1 w-full min-h-0 overflow-hidden p-0 m-0 outline-none">
            {children}
          </main>
        ) : (
          <div className="flex-1 flex flex-col min-h-0 overflow-x-hidden">
            <main
              id="main-content"
              tabIndex={-1}
              className="flex-1 w-full max-w-[1320px] mx-auto px-5 sm:px-8 lg:px-10 py-6 sm:py-8 pb-24 lg:pb-12 outline-none"
            >
              {children}
            </main>
          </div>
        )}

        {/* Mobile Bottom Bar */}
        {!isCompiler && (
          <nav
            aria-label="Mobile Navigation"
            className="fixed bottom-0 inset-x-0 z-30 lg:hidden glass-bottom-nav border-t border-line pb-safe select-none"
          >
            <div className="grid grid-cols-5 items-center max-w-lg mx-auto px-1 py-1">
              {MOBILE_NAV_LINKS.map(({ to, label, Icon: TabIcon, hasBadge }) => {
                const active = checkIsActive(to, location);
                const badge = hasBadge ? revisionCount : 0;
                return (
                  <NavLink
                    key={to}
                    to={to}
                    className={`relative flex flex-col items-center justify-center py-1.5 rounded-lg min-h-[48px] transition-colors ${
                      active ? 'text-accent' : 'text-muted hover:text-text'
                    }`}
                  >
                    <TabIcon className="w-[18px] h-[18px] stroke-[1.75]" />
                    {badge > 0 && (
                      <span className="absolute top-1.5 right-4 w-1.5 h-1.5 rounded-full bg-accent" />
                    )}
                    <span className="text-[10.5px] font-medium mt-1">{label}</span>
                  </NavLink>
                );
              })}
            </div>
          </nav>
        )}
      </div>

      {isQuickAddOpen && (
        <ProblemForm
          isOpen={isQuickAddOpen}
          onClose={() => setIsQuickAddOpen(false)}
          onSuccess={() => window.dispatchEvent(new CustomEvent('problem-created'))}
        />
      )}

      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenQuickAdd={() => setIsQuickAddOpen(true)}
      />

      <InstallAppBanner />
      <PlatformOnboardingModal />
    </div>
  );
};

export default AppShell;
