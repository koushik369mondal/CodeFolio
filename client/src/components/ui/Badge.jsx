import React from 'react';

/**
 * Clean, minimal Badge — text color + subtle soft tint, no heavy borders.
 */
const variantMap = {
  default:  'text-text-secondary bg-surface-2',
  easy:     'text-easy bg-easy/10',
  medium:   'text-medium bg-medium/10',
  hard:     'text-hard bg-hard/10',
  success:  'text-success bg-success/10',
  danger:   'text-danger bg-danger/10',
  special:  'text-accent bg-accent/10',
  accent:   'text-accent bg-accent/10',
  online:   'text-easy bg-easy/10',
};

const sizeMap = {
  xs: 'px-2 py-0.5 text-[11px] gap-1',
  sm: 'px-2 py-0.5 text-xs gap-1',
  md: 'px-2.5 py-1 text-xs gap-1.5',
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
      className={`inline-flex items-center font-medium rounded-full whitespace-nowrap
        ${variantMap[variant] ?? variantMap.default}
        ${sizeMap[size] ?? sizeMap.sm}
        ${className}`}
      {...props}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current shrink-0" />}
      {children}
    </span>
  );
};

export default Badge;
