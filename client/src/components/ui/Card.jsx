import React from 'react';

/**
 * ChaiUI Card
 * Warm hairline card with no drop shadow, faint fill, subtle blur, and smooth opacity transition.
 */
const Card = ({
  className = '',
  hover = true,
  padding = 'p-5',
  children,
  ...props
}) => {
  return (
    <div
      className={`
        card-chai rounded-xl relative
        ${hover ? 'sm:opacity-95 sm:hover:opacity-100' : ''}
        ${padding}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  );
};

/**
 * CardHeader: title in Montserrat with sentence case
 */
Card.Header = ({ title, description, action, className = '' }) => (
  <div className={`flex items-start justify-between gap-4 mb-4 ${className}`}>
    <div>
      <h3 className="text-sm sm:text-base font-semibold text-foreground tracking-tight">
        {title}
      </h3>
      {description && (
        <p className="text-xs text-muted mt-1 leading-relaxed">
          {description}
        </p>
      )}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

/**
 * CardDivider: subtle hairline rule
 */
Card.Divider = ({ className = '' }) => (
  <div className={`border-t border-card-edge -mx-5 my-4 ${className}`} />
);

export default Card;
