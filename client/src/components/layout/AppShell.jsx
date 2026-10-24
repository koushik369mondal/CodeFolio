import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { fetchProfileAnalytics, fetchRevisionQueue } from '../../api/analytics';
import InstallAppBanner from './InstallAppBanner';
import ProblemForm from '../ProblemForm';
import CommandPalette from '../ui/CommandPalette';
import BrandLogo from '../ui/BrandLogo';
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
  Cpu,
  BarChart3,
  Settings,
  Repeat,
  Terminal,
} from 'lucide-react';
import { scrollToTop } from '../common/SmoothScroll';
import Backdrop from '../common/Backdrop';

/**
 * Universal active-state resolver supporting tab query parameters and hash anchors.
 */
export const checkIsActive = (to, location) => {
  const currentPath = location.pathname;
  const currentSearch = location.search;

  if (to === '/compiler') {
    return currentPath === '/compiler' || currentPath.startsWith('/compiler/');
  }
  if (to === '/overview' || to === '/dashboard') {
    return currentPath === '/overview' || currentPath === '/dashboard';
  }
  if (to === '/problems' || to === '/practice') {
    return (
      currentPath === '/problems' ||
      currentPath.startsWith('/problems/') ||
      currentPath === '/practice' ||
      currentPath.startsWith('/practice/')
    );
  }
  if (to === '/review' || to === '/revision') {
    return currentPath === '/review' || currentPath === '/revision';
  }
  if (to === '/skills') {
    return currentPath === '/skills';
  }
  if (to === '/analytics' || to === '/profile?tab=activity') {
    return currentPath === '/analytics' || (currentPath === '/profile' && currentSearch.includes('tab=activity'));
  }
  if (to === '/platforms' || to === '/profile?tab=platforms') {
    return currentPath === '/platforms' || (currentPath === '/profile' && currentSearch.includes('tab=platforms'));
  }
  if (to === '/settings' || to === '/profile?tab=settings') {
    return currentPath === '/settings' || (currentPath === '/profile' && currentSearch.includes('tab=settings'));
  }
  if (to === '/profile') {
    return (
      currentPath === '/profile' &&
      !currentSearch.includes('tab=activity') &&
      !currentSearch.includes('tab=platforms') &&
      !currentSearch.includes('tab=settings')
    );
  }
  return false;
};

export const NAV_SECTIONS = [
  {
    id: 'workspace',
    title: 'Workspace',
    items: [
      { to: '/overview', label: 'Overview', Icon: LayoutDashboard },
      { to: '/compiler', label: 'Compiler', Icon: Terminal },
      { to: '/problems', label: 'Problems', Icon: Code2 },
      { to: '/review', label: 'Review', Icon: RotateCcw, hasBadge: true },
    ],
  },
  {
    id: 'progress',
    title: 'Progress',
    items: [
      { to: '/skills', label: 'Skills', Icon: Cpu },
      { to: '/analytics', label: 'Analytics', Icon: BarChart3 },
    ],
  },
  {
    id: 'connections',
    title: 'Connections',
    items: [
      { to: '/platforms', label: 'Platforms', Icon: Globe },
    ],
  },
  {
    id: 'account',
    title: 'Account',
    items: [
      { to: '/settings', label: 'Settings', Icon: Settings },
    ],
  },
];

export const MOBILE_NAV_LINKS = [
  { to: '/overview', label: 'Overview', Icon: LayoutDashboard },
  { to: '/compiler', label: 'Compiler', Icon: Terminal },
  { to: '/problems', label: 'Problems', Icon: Code2 },
  { to: '/review', label: 'Review', Icon: RotateCcw, hasBadge: true },
  { to: '/profile', label: 'Profile', Icon: User },
];

/* ── User Profile Popover Menu (Desktop & Mobile) ───────────────────── */
const UserMenuDropdown = ({ isOpen, onClose, user, initials, streak, revisionCount, onLogout }) => {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex flex-col justify-start">
      {/* Clickable Backdrop: Soft blur & dim on mobile, transparent click-catcher on desktop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs sm:bg-black/15 transition-opacity animate-in fade-in duration-150 cursor-pointer"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }}
        onTouchEnd={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }}
        aria-hidden="true"
      />

      {/* Floating Popover Card */}
      <div
        onClick={(e) => e.stopPropagation()}
        onTouchEnd={(e) => e.stopPropagation()}
        className="relative z-50 mx-3 mt-16 sm:mx-0 sm:mt-[62px] sm:self-end sm:mr-4 w-auto sm:w-80 rounded-2xl bg-card/98 backdrop-blur-2xl border border-card-edge p-3 animate-in fade-in zoom-in-95 duration-150 select-none max-w-sm"
      >
        {/* User Info Header with Close (X) button */}
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-surface-2/60 border border-line/50 mb-2.5">
          {user?.avatar ? (
            <img
              src={user.avatar}
              alt={user.name}
              className="w-10 h-10 rounded-xl object-cover border border-line shrink-0"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-surface-2 border border-line flex items-center justify-center text-sm font-bold text-accent shrink-0">
              {initials}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-text truncate">
              {user?.name || 'CodeFolio Dev'}
            </p>
            <p className="text-xs text-muted truncate">{user?.email}</p>
          </div>
          {/* Explicit Close Button for Mobile & Desktop */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClose();
            }}
            className="p-1.5 rounded-lg text-text-secondary hover:text-text hover:bg-surface-2 transition-colors cursor-pointer shrink-0"
            aria-label="Close menu"
            title="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Metrics Bar */}
        <div className="grid grid-cols-2 gap-2 mb-2.5">
          <NavLink
            to="/profile"
            onClick={onClose}
            className="flex items-center gap-2 p-2 rounded-xl bg-accent/10 border border-accent/20 hover:bg-accent/15 transition-colors"
          >
            <Flame className="w-4 h-4 text-accent shrink-0" />
            <div className="min-w-0">
              <span className="block text-[10px] uppercase tracking-wider text-muted font-medium">Streak</span>
              <span className="block text-xs font-bold text-accent tabular-nums">
                {streak != null && streak > 0 ? `${streak} Days` : '1 Day'}
              </span>
            </div>
          </NavLink>

          <NavLink
            to="/review"
            onClick={onClose}
            className="flex items-center gap-2 p-2 rounded-xl bg-surface-2/80 border border-line/60 hover:bg-surface-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4 text-easy shrink-0" />
            <div className="min-w-0">
              <span className="block text-[10px] uppercase tracking-wider text-muted font-medium">Review</span>
              <span className="block text-xs font-bold text-text tabular-nums">
                {revisionCount > 0 ? `${revisionCount} Due` : 'Caught Up'}
              </span>
            </div>
          </NavLink>
        </div>

        {/* Menu Links */}
        <div className="space-y-0.5 border-t border-line/60 pt-2 mb-2">
          <NavLink
            to="/overview"
            onClick={onClose}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-text-secondary hover:text-text hover:bg-surface-2 transition-colors active:scale-98"
          >
            <LayoutDashboard className="w-4 h-4 text-muted" />
            <span>Overview</span>
          </NavLink>
          <NavLink
            to="/practice"
            onClick={onClose}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-text-secondary hover:text-text hover:bg-surface-2 transition-colors active:scale-98"
          >
            <Code2 className="w-4 h-4 text-muted" />
            <span>Practice</span>
          </NavLink>
          <NavLink
            to="/review"
            onClick={onClose}
            className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-text-secondary hover:text-text hover:bg-surface-2 transition-colors active:scale-98"
          >
            <div className="flex items-center gap-2.5">
              <RotateCcw className="w-4 h-4 text-muted" />
              <span>Review Queue</span>
            </div>
            {revisionCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-accent text-bg tabular-nums">
                {revisionCount}
              </span>
            )}
          </NavLink>
          <NavLink
            to="/analytics"
            onClick={onClose}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-text-secondary hover:text-text hover:bg-surface-2 transition-colors active:scale-98"
          >
            <BarChart3 className="w-4 h-4 text-muted" />
            <span>Analytics</span>
          </NavLink>
          <NavLink
            to="/platforms"
            onClick={onClose}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-text-secondary hover:text-text hover:bg-surface-2 transition-colors active:scale-98"
          >
            <Globe className="w-4 h-4 text-accent" />
            <span className="flex items-center justify-between w-full">
              <span>Platforms</span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-accent/15 text-accent font-mono">Sync</span>
            </span>
          </NavLink>
          <NavLink
            to="/profile"
            onClick={onClose}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-text-secondary hover:text-text hover:bg-surface-2 transition-colors active:scale-98"
          >
            <User className="w-4 h-4 text-muted" />
            <span>Profile</span>
          </NavLink>
          <NavLink
            to="/settings"
            onClick={onClose}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-text-secondary hover:text-text hover:bg-surface-2 transition-colors active:scale-98"
          >
            <Settings className="w-4 h-4 text-muted" />
            <span>Settings</span>
          </NavLink>
        </div>

        {/* Sign Out Button */}
        <div className="border-t border-line/60 pt-2">
          <button
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-xs font-medium text-text-secondary hover:text-danger hover:bg-danger/10 transition-colors cursor-pointer active:scale-98"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Brand Footer */}
        <div className="mt-2 pt-2 border-t border-line/40 flex items-center justify-between text-[11px] text-muted px-1 select-none">
          <div className="flex items-center gap-1.5">
            <img src="/logo.png" alt="CodeFolio" className="w-3.5 h-3.5 rounded object-cover" />
            <span className="font-mono font-medium">CodeFolio</span>
          </div>
          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-2 border border-line/60">DEV SUITE</span>
        </div>
      </div>
    </div>,
    document.body
  );
};

/* ── Sidebar component (Desktop) ────────────────────────────────────── */
const Sidebar = ({ collapsed, onToggle, streak, revisionCount, onLogout }) => {
  const { user } = useAuth();
  const location = useLocation();

  // Derive initials for avatar
  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : 'U';

  const handleNavClick = (to) => {
    if (to === '/overview#skills' || to === '/dashboard#skills') {
      const el = document.getElementById('skills');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const SideNavLink = ({ to, label, Icon: NavIcon, hasBadge = false }) => {
    const badge = hasBadge ? revisionCount : 0;
    const active = checkIsActive(to, location);

    return (
      <NavLink
        to={to}
        onClick={() => handleNavClick(to)}
        className={`
          group relative flex items-center gap-3 px-3 py-2 rounded-lg font-medium text-xs
          transition-all duration-150 select-none
          ${active
            ? 'bg-accent/12 text-accent font-semibold border border-accent/25'
            : 'text-text-secondary hover:text-text hover:bg-surface-2 border border-transparent'
          }
        `}
      >
        <span className={`shrink-0 transition-colors ${active ? 'text-accent' : 'text-text-secondary group-hover:text-text'}`}>
          <NavIcon className="w-4 h-4" />
        </span>
        {!collapsed ? (
          <>
            <span className="truncate flex-1 tracking-tight">{label}</span>
            {badge > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-accent/15 text-accent border border-accent/25 tabular-nums leading-none">
                {badge > 99 ? '99+' : badge}
              </span>
            )}
          </>
        ) : (
          <>
            {badge > 0 && (
              <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-neutral-300" />
            )}
            <span className="pointer-events-none absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-card border border-card-edge text-text text-xs font-medium whitespace-nowrap opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 z-50 flex items-center gap-2">
              <span>{label}</span>
              {badge > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-accent/20 text-accent text-[10px] font-mono font-bold">
                  {badge}
                </span>
              )}
            </span>
          </>
        )}
      </NavLink>
    );
  };

  return (
    <aside
      className={`
        flex flex-col h-full bg-surface border-r border-line/70
        transition-all duration-200 ease-in-out select-none
        ${collapsed ? 'w-[68px] overflow-visible' : 'w-[244px] overflow-hidden'}
      `}
    >
      {/* ── Logo ──────────────────────────────── */}
      <div className="flex items-center h-14 sm:h-[60px] px-3.5 border-b border-line/70 shrink-0">
        <NavLink to="/overview" className="flex items-center gap-2.5 min-w-0">
          <BrandLogo size="md" showText={!collapsed} />
        </NavLink>
        {!collapsed && (
          <button
            onClick={onToggle}
            className="ml-auto p-1.5 rounded-lg text-text-secondary hover:text-text hover:bg-surface-2 transition-colors cursor-pointer"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* ── Nav ───────────────────────────────── */}
      <nav className={`flex-1 p-2.5 space-y-1 ${collapsed ? 'overflow-visible' : 'overflow-y-auto'}`}>
        {collapsed && (
          <button
            onClick={onToggle}
            className="group relative w-full flex items-center justify-center p-2 mb-2 rounded-xl text-text-secondary hover:text-text hover:bg-surface-2 transition-colors cursor-pointer"
            aria-label="Expand sidebar"
          >
            <ChevronRight className="w-4 h-4" />
            <span className="pointer-events-none absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-card border border-card-edge text-text text-xs font-medium whitespace-nowrap opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 z-50">
              Expand sidebar
            </span>
          </button>
        )}

        {NAV_SECTIONS.map((section, sectionIdx) => (
          <div key={section.id} className={sectionIdx > 0 ? (collapsed ? 'my-1.5' : 'mt-3') : ''}>
            {!collapsed ? (
              <p className="px-3 pb-1 pt-1.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-muted/70 select-none">
                {section.title}
              </p>
            ) : (
              sectionIdx > 0 && <div className="my-1.5 mx-2 border-t border-line/50" />
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => (
                <SideNavLink
                  key={item.to}
                  to={item.to}
                  label={item.label}
                  Icon={item.Icon}
                  hasBadge={item.hasBadge}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* ── Streak strip ──────────────────────── */}
      {!collapsed ? (
        <NavLink
          to="/profile"
          className="mx-2.5 mb-2.5 p-2.5 rounded-xl bg-surface-2/70 border border-line/70 hover:border-accent/40 transition-all block group shrink-0 hover:bg-surface-2 shadow-xs"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-accent/15 border border-accent/25 flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4 text-accent" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-mono uppercase tracking-wider text-muted">Practice Streak</p>
              <p className="text-xs font-semibold text-text tabular-nums flex items-center gap-1.5">
                <span>{streak != null && streak > 0 ? `${streak} day${streak !== 1 ? 's' : ''}` : 'Daily Practice'}</span>
              </p>
            </div>
          </div>
        </NavLink>
      ) : (
        streak != null && streak > 0 && (
          <NavLink
            to="/profile"
            className="group relative mx-auto mb-2 w-9 h-9 rounded-xl bg-accent/12 border border-accent/25 flex items-center justify-center text-accent hover:bg-accent/20 transition-colors shrink-0 shadow-xs"
            aria-label={`${streak} day streak`}
          >
            <Flame className="w-4 h-4 text-accent" />
            <span className="pointer-events-none absolute left-full ml-2.5 px-2.5 py-1 rounded-md bg-surface-2 text-text text-xs font-semibold whitespace-nowrap shadow-dropdown border border-line opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 z-50">
              {streak} day streak
            </span>
          </NavLink>
        )
      )}

      {/* ── User footer ───────────────────────── */}
      <div className={`shrink-0 border-t border-line/70 p-2.5 ${collapsed ? 'flex flex-col items-center gap-1.5' : ''}`}>
        {collapsed ? (
          <>
            <NavLink
              to="/profile"
              className="group relative cursor-pointer"
              aria-label="View Profile"
            >
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-lg object-cover border border-line/80 group-hover:border-accent transition-colors" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-surface-2 border border-line/80 flex items-center justify-center text-xs font-semibold text-text-secondary group-hover:text-text transition-colors">
                  {initials}
                </div>
              )}
              <span className="pointer-events-none absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-card border border-card-edge text-text text-xs font-medium whitespace-nowrap opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 z-50">
                {user?.name || 'Profile'}
              </span>
            </NavLink>
            <NavLink
              to="/settings"
              className="group relative p-2 rounded-lg text-text-secondary hover:text-text hover:bg-surface-2 transition-colors cursor-pointer"
              aria-label="Settings"
            >
              <Settings className="w-4 h-4" />
              <span className="pointer-events-none absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-card border border-card-edge text-text text-xs font-medium whitespace-nowrap opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 z-50">
                Settings
              </span>
            </NavLink>
            <button
              onClick={onLogout}
              className="group relative p-2 rounded-lg text-text-secondary hover:text-danger hover:bg-danger/10 transition-colors cursor-pointer"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
              <span className="pointer-events-none absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-card border border-card-edge text-text text-xs font-medium whitespace-nowrap opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 z-50">
                Sign out
              </span>
            </button>
          </>
        ) : (
          <div className="flex items-center gap-2 p-1 rounded-xl bg-surface-2/40 border border-line/40">
            <NavLink to="/profile" className="flex items-center gap-2.5 min-w-0 flex-1 group" title="View Profile">
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-lg object-cover border border-line/80 group-hover:border-accent transition-colors shrink-0" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-surface-2 border border-line/80 flex items-center justify-center shrink-0">
                  <span className="text-xs font-semibold text-text-secondary group-hover:text-accent transition-colors">{initials}</span>
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-text truncate group-hover:text-accent transition-colors">
                  {user?.name || 'User'}
                </p>
                <p className="text-[11px] text-muted truncate">{user?.email}</p>
              </div>
            </NavLink>
            <NavLink
              to="/settings"
              className="p-1.5 rounded-lg text-text-secondary hover:text-text hover:bg-surface-2 transition-colors shrink-0 cursor-pointer"
              title="Account Settings"
              aria-label="Settings"
            >
              <Settings className="w-4 h-4" />
            </NavLink>
            <button
              onClick={onLogout}
              className="p-1.5 rounded-lg text-text-secondary hover:text-danger hover:bg-danger/10 transition-colors shrink-0 cursor-pointer"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};

/* ── AppShell: top-level layout wrapper ─────────────────────────── */
const AppShell = ({ children }) => {
  const { isAuthenticated, user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Desktop collapse state (persisted)
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('sidebar_collapsed') === 'true'; } catch { return false; }
  });

  const [streak, setStreak] = useState(null);
  const [revisionCount, setRevisionCount] = useState(0);

  // Quick Problem Creation modal state
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);

  // Command Palette spotlight modal state
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  // User Profile Dropdown Popover state
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  // Close user dropdown on route change
  useEffect(() => {
    setIsUserMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Live streak & revision count fetch on mount/auth (and event-driven upon problem updates)
  useEffect(() => {
    if (isAuthenticated) {
      fetchProfileAnalytics()
        .then((res) => {
          if (res?.data?.currentStreak !== undefined) {
            setStreak(res.data.currentStreak);
          }
        })
        .catch(() => { });

      fetchRevisionQueue()
        .then((res) => {
          if (Array.isArray(res?.data)) {
            setRevisionCount(res.data.length);
          }
        })
        .catch(() => { });
    }
  }, [isAuthenticated]);

  const toggleCollapsed = () => {
    setCollapsed(prev => {
      const next = !prev;
      try { localStorage.setItem('sidebar_collapsed', String(next)); } catch { }
      return next;
    });
  };

  // Listen to problem-created event to update streak & revision queue
  useEffect(() => {
    const handleProblemCreated = () => {
      fetchProfileAnalytics()
        .then((res) => {
          if (res?.data?.currentStreak !== undefined) {
            setStreak(res.data.currentStreak);
          }
        })
        .catch(() => { });

      fetchRevisionQueue()
        .then((res) => {
          if (Array.isArray(res?.data)) {
            setRevisionCount(res.data.length);
          }
        })
        .catch(() => { });
    };
    window.addEventListener('problem-created', handleProblemCreated);
    return () => window.removeEventListener('problem-created', handleProblemCreated);
  }, []);

  // Listen to open-quick-add custom event from anywhere in the app
  useEffect(() => {
    const handleOpenQuickAdd = () => setIsQuickAddOpen(true);
    window.addEventListener('open-quick-add', handleOpenQuickAdd);
    return () => window.removeEventListener('open-quick-add', handleOpenQuickAdd);
  }, []);

  // Derive initials for avatar
  const initials = useMemo(() => {
    if (user?.name) {
      return user.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    }
    return (user?.email?.[0] ?? 'U').toUpperCase();
  }, [user]);

  // Contextual breadcrumb determination (without bullet dots)
  const breadcrumb = useMemo(() => {
    const p = location.pathname;
    const s = location.search;
    const h = location.hash;

    if (p.startsWith('/compiler')) {
      return { section: 'Workspace', page: 'Compiler', subpage: 'Interactive Sandbox' };
    }
    if (p.startsWith('/overview') || p.startsWith('/dashboard')) {
      return { section: 'Workspace', page: 'Overview', subpage: 'Cockpit & Velocity' };
    }
    if (p === '/practice' || p === '/problems') {
      return { section: 'Workspace', page: 'Problems', subpage: 'Catalog & Tracker' };
    }
    if (p.startsWith('/practice/') || p.startsWith('/problems/')) {
      return { section: 'Workspace', page: 'Problems', subpage: 'Problem Details' };
    }
    if (p.startsWith('/review') || p.startsWith('/revision')) {
      return { section: 'Workspace', page: 'Review', subpage: 'Spaced Repetition' };
    }
    if (p.startsWith('/skills')) {
      return { section: 'Progress', page: 'Skills', subpage: 'Topic Diagnostics' };
    }
    if (p === '/analytics' || s.includes('tab=activity')) {
      return { section: 'Progress', page: 'Analytics', subpage: 'Activity Matrix' };
    }
    if (p === '/platforms' || s.includes('tab=platforms')) {
      return { section: 'Connections', page: 'Platforms', subpage: 'Sync Hub' };
    }
    if (p === '/settings' || s.includes('tab=settings')) {
      return { section: 'Account', page: 'Settings', subpage: 'Preferences & Data' };
    }
    if (p.startsWith('/profile')) {
      return { section: 'Account', page: 'Profile', subpage: 'Developer Profile' };
    }
    return { section: 'Workspace', page: 'App', subpage: '' };
  }, [location.pathname, location.search, location.hash]);

  // Dynamic Chrome / Browser Tab Title
  useEffect(() => {
    const p = location.pathname;
    const s = location.search;
    const base = ' · CodeFolio';

    if (p.startsWith('/compiler')) {
      // Set by CompilerPage dynamically if problem is loaded
      if (!document.title.includes('· Compiler')) {
        document.title = `Compiler${base}`;
      }
    } else if (p.startsWith('/overview') || p.startsWith('/dashboard') || p === '/') {
      document.title = `Overview${base}`;
    } else if (p === '/practice' || p === '/problems') {
      document.title = `Problems${base}`;
    } else if (p.startsWith('/practice/') || p.startsWith('/problems/')) {
      if (!document.title.includes('· CodeFolio') || document.title.startsWith('Overview') || document.title.startsWith('Dashboard')) {
        document.title = `Problem Details${base}`;
      }
    } else if (p.startsWith('/review') || p.startsWith('/revision')) {
      document.title = revisionCount > 0 ? `(${revisionCount}) Review${base}` : `Review${base}`;
    } else if (p.startsWith('/skills')) {
      document.title = `Skills${base}`;
    } else if (p === '/platforms' || s.includes('tab=platforms')) {
      document.title = `Platforms${base}`;
    } else if (p === '/analytics' || s.includes('tab=activity')) {
      document.title = `Analytics${base}`;
    } else if (p === '/settings' || s.includes('tab=settings')) {
      document.title = `Settings${base}`;
    } else if (p.startsWith('/profile')) {
      document.title = `Profile${base}`;
    }

    // Reset window scroll to top smoothly on route change (unless hash link)
    if (!location.hash) {
      scrollToTop(true);
    }
  }, [location.pathname, location.search, location.hash, revisionCount]);

  // Command / Search Pill click action
  const handleSearchPillClick = () => {
    setIsCommandPaletteOpen(true);
  };

  // Global keyboard shortcuts: Cmd+K / Ctrl+K and '/' to trigger Command Palette
  useEffect(() => {
    const handleKeyDown = (e) => {
      const isInputActive = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }

      const isProblemsPage = location.pathname === '/practice' || location.pathname === '/problems';
      if (e.key === '/' && !isInputActive && !isQuickAddOpen && !isCommandPaletteOpen && !isProblemsPage) {
        e.preventDefault();
        setIsCommandPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isQuickAddOpen, isCommandPaletteOpen, location.pathname]);

  const handleQuickAddSuccess = () => {
    window.dispatchEvent(new CustomEvent('problem-created'));
  };

// Public pages: no sidebar
  if (!isAuthenticated) {
    return (
      <div className="min-h-dvh flex flex-col text-text bg-bg">
        {children}
      </div>
    );
  }

  return (
    <div className={`flex text-text bg-bg ${location.pathname.startsWith('/compiler') ? 'h-dvh max-h-dvh overflow-hidden' : 'min-h-dvh'}`}>

      {/* ── Desktop sidebar ─────────────────────── */}
      <div className={`hidden lg:flex shrink-0 z-20 ${location.pathname.startsWith('/compiler') ? 'h-full overflow-hidden' : 'h-screen sticky top-0'}`}>
        <Sidebar
          collapsed={collapsed}
          onToggle={toggleCollapsed}
          streak={streak}
          revisionCount={revisionCount}
          onLogout={handleLogout}
        />
      </div>

      {/* ── Main area ───────────────────────────── */}
      <div className={`flex-1 flex flex-col min-w-0 ${location.pathname.startsWith('/compiler') ? 'h-full overflow-hidden' : ''}`}>

        {/* ── Top Header Ribbon ───────────────────── */}
        <header className="sticky top-0 z-30 flex items-center justify-between h-14 sm:h-[60px] px-3 sm:px-6 border-b border-line/70 glass-nav shrink-0">

          {/* Left: Mobile Brand Logo OR Desktop Breadcrumbs */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <NavLink to="/overview" className="flex items-center gap-2 lg:hidden shrink-0 select-none" title="CodeFolio">
              <BrandLogo size="md" showText={true} textClassName="text-sm font-bold tracking-tight inline" />
            </NavLink>

            {/* Desktop Breadcrumbs (IDE Terminal Style) */}
            <nav aria-label="Breadcrumb" className="hidden lg:flex items-center gap-2 text-xs font-mono select-none">
              <span className="text-muted/80 flex items-center gap-1">
                <span className="text-accent">&gt;</span>
                <span>codefolio</span>
              </span>
              <span className="text-muted/50">/</span>
              <span className="px-2 py-0.5 rounded-md bg-surface-2 border border-line/70 text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                {breadcrumb.section}
              </span>
              <span className="text-muted/50">/</span>
              <span className="text-accent font-semibold">
                {breadcrumb.page}
              </span>
              {breadcrumb.subpage && (
                <>
                  <span className="text-muted/50">/</span>
                  <span className="text-text font-semibold">
                    {breadcrumb.subpage}
                  </span>
                </>
              )}
            </nav>
          </div>

          {/* Center: Command / Search Pill (Desktop/Tablet only) */}
          <div className="hidden md:flex items-center justify-center flex-1 max-w-md mx-4">
            <button
              type="button"
              onClick={handleSearchPillClick}
              className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-surface-2/90 hover:bg-surface-2 border border-line/80 hover:border-accent/50 text-text-secondary hover:text-text transition-all duration-200 group w-full text-xs shadow-inner cursor-pointer hover:shadow-[0_0_16px_rgba(245,158,11,0.18)]"
              title="Search problems and topics (Press / or Ctrl+K)"
            >
              <div className="flex items-center gap-1 font-mono text-[11px] text-emerald-400 font-bold shrink-0">
                <span>&gt;_</span>
              </div>
              <span className="truncate flex-1 text-left font-normal text-text-secondary/90">Quick search problems, tags, topics...</span>
              <div className="flex items-center gap-1 shrink-0 font-mono">
                <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[10px] text-text-secondary bg-surface border border-line/80 rounded-md shadow-xs group-hover:text-accent group-hover:border-accent/40">
                  ⌘K
                </kbd>
                <kbd className="inline-flex items-center px-1.5 py-0.5 text-[10px] text-text-secondary bg-surface border border-line/80 rounded-md shadow-xs group-hover:text-accent group-hover:border-accent/40">
                  /
                </kbd>
              </div>
            </button>
          </div>

          {/* Right: Actions & User Profile */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Mobile search trigger button: frosted circular lens */}
            <button
              type="button"
              onClick={() => setIsCommandPaletteOpen(true)}
              className="md:hidden flex items-center justify-center w-9 h-9 rounded-full bg-surface-2/90 hover:bg-surface-2 border border-line/90 hover:border-accent/40 text-text-secondary hover:text-accent shadow-xs active:scale-90 transition-all cursor-pointer group"
              aria-label="Search problems and actions"
              title="Search problems"
            >
              <Search className="w-4 h-4 transition-transform duration-150 group-hover:scale-110" />
            </button>

            {/* Practice Streak Badge */}
            {streak != null && streak > 0 && (
              <NavLink
                to="/profile"
                className="hidden min-[380px]:flex items-center gap-1.5 h-9 px-2.5 rounded-lg border border-line bg-surface-2 text-xs font-mono font-medium tabular-nums text-text-secondary hover:text-text hover:border-accent/40 transition-colors"
                title={`${streak} day practice streak`}
              >
                <Flame className="w-3.5 h-3.5 text-accent" />
                <span>{streak}d</span>
              </NavLink>
            )}

            {/* Quick Add Problem Button */}
            <button
              type="button"
              onClick={() => setIsQuickAddOpen(true)}
              className="btn-primary inline-flex h-9 items-center justify-center gap-1.5 px-3.5 text-xs font-medium cursor-pointer shrink-0"
              aria-label="Create new problem"
              title="Create new problem"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span className="hidden sm:inline">New problem</span>
            </button>

            {/* User Profile Avatar & Dropdown Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsUserMenuOpen(prev => !prev);
                }}
                className={`flex items-center gap-2 p-0.5 sm:p-1 rounded-full sm:rounded-xl transition-all duration-150 cursor-pointer group active:scale-90 border ${
                  isUserMenuOpen
                    ? 'border-accent bg-accent/15 ring-2 ring-accent/30'
                    : 'border-transparent hover:border-line/70 hover:bg-surface-2/80'
                }`}
                aria-label="User menu"
                title={user?.name || 'Account'}
              >
                <div className="relative">
                  {user?.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-8 h-8 rounded-full sm:rounded-xl object-cover border border-line/80 group-hover:border-accent transition-colors"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full sm:rounded-xl bg-surface-2 border border-line/80 flex items-center justify-center text-xs font-bold text-accent group-hover:border-accent transition-colors">
                      {initials}
                    </div>
                  )}
                </div>
                <div className="hidden xl:flex flex-col text-left">
                  <span className="text-xs font-semibold text-text truncate max-w-[110px]">
                    {user?.name || 'User'}
                  </span>
                  <span className="text-[11px] text-muted leading-none">
                    Pro Learner
                  </span>
                </div>
                <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-muted group-hover:text-text transition-colors" />
              </button>

              {/* Dropdown Popover */}
              {isUserMenuOpen && (
                <UserMenuDropdown
                  isOpen={isUserMenuOpen}
                  onClose={() => setIsUserMenuOpen(false)}
                  user={user}
                  initials={initials}
                  streak={streak}
                  revisionCount={revisionCount}
                  onLogout={handleLogout}
                />
              )}
            </div>
          </div>
        </header>

        {/* ── Main Content Area ─────────────────────────────────── */}
        {location.pathname.startsWith('/compiler') ? (
          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 w-full min-h-0 overflow-hidden p-0 m-0 outline-none"
          >
            {children}
          </main>
        ) : (
          <div className="relative isolate overflow-x-hidden flex-1 flex flex-col min-h-0">
            <Backdrop />
            <main
              id="main-content"
              tabIndex={-1}
              className="flex-1 w-full max-w-[1560px] mx-auto p-4 sm:p-6 lg:p-8 xl:p-10 pb-24 lg:pb-12 outline-none focus:outline-none"
            >
              {children}
            </main>

            {/* ChaiUI Footer with 10% faded hairline */}
            <footer className="relative max-w-[1560px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-8 mt-auto text-xs text-muted chai-footer-hairline flex flex-col sm:flex-row items-center justify-between gap-3 select-none">
              <div className="flex items-center gap-2">
                <span className="font-brand text-sm font-medium text-foreground">codefolio<span className="text-orange-500 font-bold">.</span></span>
                <span className="text-muted/60">·</span>
                <span>Consistent problem solving and spaced recall.</span>
              </div>
              <div className="flex items-center gap-4 text-muted/70 text-[11px]">
                <span>Dark default</span>
                <span>v2.4</span>
              </div>
            </footer>
          </div>
        )}

        {/* ── Fixed Bottom Tab Bar Navigation (< lg) ── */}
        {!location.pathname.startsWith('/compiler') && (
          <nav
            aria-label="Bottom Tab Navigation"
            className="fixed bottom-0 inset-x-0 z-40 lg:hidden glass-bottom-nav border-t border-line/70 shadow-[0_-8px_30px_rgba(0,0,0,0.4)] pb-safe select-none"
          >
            <div className="grid grid-cols-5 items-center w-full max-w-lg mx-auto px-1 py-1">
              {MOBILE_NAV_LINKS.map(({ to, label, Icon: TabIcon, hasBadge }) => {
                const badge = hasBadge ? revisionCount : 0;
                const active = checkIsActive(to, location);

                return (
                  <NavLink
                    key={to}
                    to={to}
                    className={`
                      relative flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl transition-all duration-200 min-h-[48px] cursor-pointer select-none active:scale-95
                      ${active ? 'text-accent font-semibold' : 'text-text-secondary hover:text-text'}
                    `}
                  >
                    {/* Illuminated Top Indicator Bar */}
                    {active && (
                      <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-8 h-[2.5px] rounded-full bg-accent nav-active-glow" />
                    )}

                    {/* Icon Container with soft active pill */}
                    <div className={`relative flex items-center justify-center w-9 h-7 rounded-lg transition-all duration-200 ${active ? 'bg-accent/12' : ''}`}>
                      <TabIcon className={`w-4.5 h-4.5 transition-transform duration-200 ${active ? 'text-accent scale-110' : 'text-text-secondary'}`} />
                      {badge > 0 && (
                        <span className="absolute -top-1 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-accent text-bg text-[10px] font-bold tabular-nums flex items-center justify-center border border-[#1e1e1e] shadow-xs">
                          {badge > 9 ? '9+' : badge}
                        </span>
                      )}
                    </div>

                    {/* Tab label */}
                    <span className={`text-[10px] tracking-tight mt-0.5 transition-colors ${active ? 'font-semibold text-accent' : 'font-medium text-text-secondary'}`}>
                      {label}
                    </span>
                  </NavLink>
                );
              })}
            </div>
          </nav>
        )}
      </div>

      {/* Quick Add Problem Modal */}
      {isQuickAddOpen && (
        <ProblemForm
          isOpen={isQuickAddOpen}
          onClose={() => setIsQuickAddOpen(false)}
          onSuccess={handleQuickAddSuccess}
        />
      )}

      {/* Universal Command Palette Spotlight */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenQuickAdd={() => setIsQuickAddOpen(true)}
      />

      {/* PWA Install Prompt Banner */}
      <InstallAppBanner />
    </div>
  );
};

export default AppShell;
