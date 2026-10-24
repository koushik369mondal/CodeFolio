import React from 'react';
import { ArrowUpRight } from 'lucide-react';

/**
 * ChaiUI Button
 * - solid: White on dark asymmetric button (btn-asym), one per screen, with ArrowUpRight
 * - outline: Mirrored asymmetric corners (btn-asym-mirror)
 * - secondary: Neutral soft button for cards and toolbars
 * - ghost: Minimal transparent action
 * - danger: Red fill only for destructive confirmations
 */
const variants = {
  solid:     'btn-primary bg-accent text-white hover:bg-accent-hover font-medium rounded-lg shadow-sm transition-all',
  primary:   'btn-primary bg-accent text-white hover:bg-accent-hover font-medium rounded-lg shadow-sm transition-all',
  outline:   'border border-line bg-transparent text-foreground hover:bg-surface-2 hover:border-accent/40 font-medium rounded-lg transition-all',
  secondary: 'bg-surface-2 text-text border border-line hover:bg-surface-3 hover:border-accent/30 font-medium rounded-lg transition-all',
  soft:      'bg-surface-2 text-text border border-line hover:bg-surface-3 hover:border-accent/30 font-medium rounded-lg transition-all',
  ghost:     'bg-transparent text-text-secondary hover:text-text hover:bg-surface-2 font-medium rounded-lg transition-all',
  danger:    'bg-red-600 text-white hover:bg-red-700 font-medium rounded-lg transition-all',
};

const sizes = {
  xs: 'px-2.5 py-1 text-xs gap-1 min-h-[1.75rem]',
  sm: 'px-3 py-1.5 text-xs gap-1.5 min-h-[2rem]',
  md: 'px-4 py-2 text-sm gap-2 min-h-[2.25rem]',
  lg: 'px-5 py-2.5 text-base gap-2.5 min-h-[2.5rem]',
};

const Button = ({
  variant = 'secondary',
  size = 'md',
  loading = false,
  fullWidth = false,
  disabled = false,
  showArrow = false,
  className = '',
  children,
  ...props
}) => {
  const shouldRenderArrow = showArrow;

  return (
    <button
      disabled={disabled || loading}
      className={`
        inline-flex items-center justify-center select-none
        transition-colors duration-200 disabled:opacity-50 disabled:pointer-events-none cursor-pointer
        ${variants[variant] ?? variants.secondary}
        ${sizes[size] ?? sizes.md}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `}
      {...props}
    >
      {loading ? (
        <>
          <svg className="animate-spin h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <span>Loading…</span>
        </>
      ) : (
        <>
          {children}
          {shouldRenderArrow && (
            <ArrowUpRight className="size-4 shrink-0 -mr-0.5 opacity-80" aria-hidden="true" />
          )}
        </>
      )}
    </button>
  );
};

export default Button;
