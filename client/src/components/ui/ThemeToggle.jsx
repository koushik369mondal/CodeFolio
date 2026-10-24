import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export const ThemeToggle = ({ className = '', showLabel = false }) => {
  const { theme, toggleTheme, isDark } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`
        relative inline-flex items-center justify-center rounded-xl p-2
        bg-surface-2/80 hover:bg-surface-2 border border-line text-text-secondary hover:text-text
        transition-all duration-200 cursor-pointer shadow-xs active:scale-95 group
        ${showLabel ? 'gap-2 px-3' : 'w-9 h-9'}
        ${className}
      `}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <div className="relative w-4 h-4 flex items-center justify-center">
        {isDark ? (
          <Sun className="w-4 h-4 text-amber-400 group-hover:rotate-45 transition-transform duration-300" />
        ) : (
          <Moon className="w-4 h-4 text-slate-600 group-hover:-rotate-12 transition-transform duration-300" />
        )}
      </div>

      {showLabel && (
        <span className="text-xs font-medium capitalize">
          {isDark ? 'Light' : 'Dark'} mode
        </span>
      )}
    </button>
  );
};

export default ThemeToggle;
