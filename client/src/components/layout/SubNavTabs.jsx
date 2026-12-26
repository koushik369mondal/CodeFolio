import React from 'react';
import { NavLink } from 'react-router-dom';

/**
 * Clean Groww-style underline secondary navigation tabs.
 */
const SubNavTabs = ({ items = [], className = '' }) => {
  return (
    <nav
      aria-label="Section Navigation"
      className={`flex items-center gap-6 border-b border-line overflow-x-auto no-scrollbar ${className}`}
    >
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            `relative py-2.5 text-[13.5px] font-medium whitespace-nowrap transition-colors shrink-0 ${
              isActive
                ? 'text-accent after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-accent after:rounded-full'
                : 'text-text-secondary hover:text-text'
            }`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
};

export const SHEETS_TABS = [
  { to: '/sheets', label: 'All Sheets', end: true },
  { to: '/daily-practice', label: 'Daily Practice' },
  { to: '/tracker', label: 'Daily Tracker' },
];

export const ANALYTICS_TABS = [
  { to: '/analytics', label: 'Activity', end: true },
  { to: '/skills', label: 'Skills' },
];

export default SubNavTabs;
