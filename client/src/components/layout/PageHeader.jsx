import React from 'react';

/**
 * PageHeader: Clean, spacious Groww-inspired page header.
 * Minimal visual noise: heading, calm subtitle, optional quiet metadata, right actions.
 */
const PageHeader = ({
  title,
  subtitle,
  badge,
  actions,
  breadcrumbs,
  className = '',
}) => {
  return (
    <header className={`space-y-1.5 ${className}`}>
      {breadcrumbs && (
        <div className="flex items-center gap-1.5 text-xs text-muted mb-2">
          {breadcrumbs}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h1 className="text-[26px] sm:text-[28px] font-semibold tracking-tight text-text leading-tight">
              {title}
            </h1>
            {badge && (
              <span className="text-xs font-medium text-muted">
                {badge}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-sm text-text-secondary mt-1 max-w-2xl leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
};

export default PageHeader;
