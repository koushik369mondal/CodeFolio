import React from 'react';

/**
 * ChaiUI Badge
 * Meaning uses colour as text or a thin outline (never heavy filled pills).
 */
const variantMap = {
  default:  'border-line text-text-secondary bg-surface-2',
  easy:     'border-[#00b8a3]/25 text-[#00b8a3] bg-[#00b8a3]/10 font-mono',
  medium:   'border-[#ffc01e]/25 text-[#ffc01e] bg-[#ffc01e]/10 font-mono',
  hard:     'border-[#ff375f]/25 text-[#ff375f] bg-[#ff375f]/10 font-mono',
  success:  'border-[#00b8a3]/25 text-[#00b8a3] bg-[#00b8a3]/10 font-mono',
  danger:   'border-[#ff375f]/25 text-[#ff375f] bg-[#ff375f]/10 font-mono',
  special:  'border-purple-500/25 text-purple-400 bg-purple-500/10 font-mono',
  accent:   'border-accent/25 text-accent bg-accent/10 font-mono',
  online:   'border-[#00b8a3]/25 text-[#00b8a3] bg-[#00b8a3]/10 font-mono',
};

const sizeMap = {
  xs: 'px-2 py-0.5 text-[11px] gap-1',
  sm: 'px-2.5 py-0.5 text-xs gap-1.5',
  md: 'px-3 py-1 text-xs gap-1.5',
};

const Badge = ({
  variant = 'default',
  size = 'sm',
  dot = false,
  className = '',
  children,
  ...props
}) => {
  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border whitespace-nowrap
        ${variantMap[variant] ?? variantMap.default}
        ${sizeMap[size] ?? sizeMap.sm}
        ${className}`}
      {...props}
    >
      {dot && (
        <span className="relative flex h-1.5 w-1.5 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 bg-current" />
          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-current" />
        </span>
      )}
      {children}
    </span>
  );
};

export default Badge;
