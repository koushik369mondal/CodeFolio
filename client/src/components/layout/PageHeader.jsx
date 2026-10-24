import React from 'react';

/**
 * PageHeader: Premium developer-tool page header (LeetCode + Claude inspired).
 * Features crisp typography, optional icon/badge, responsive layout, and actions slot.
 */
const PageHeader = ({
  title,
  subtitle,
  icon: Icon,
  badge,
  actions,
  breadcrumbs,
  className = '',
}) => {
  return (
    <div className={`space-y-2 mb-6 ${className}`}>
      {breadcrumbs && (
        <div className="flex items-center gap-1.5 text-xs text-muted font-mono mb-2">
          {breadcrumbs}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            {Icon && (
              <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/25 flex items-center justify-center text-accent shrink-0">
                <Icon className="w-4 h-4 text-accent" />
              </div>
            )}
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text leading-tight">
              {title}
            </h1>
            {badge && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-mono font-medium bg-surface-2 border border-line text-text-secondary">
                {badge}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-xs sm:text-sm text-text-secondary mt-1.5 leading-relaxed max-w-2xl">
              {subtitle}
            </p>
          )}
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start sm:self-center">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};

export default PageHeader;
