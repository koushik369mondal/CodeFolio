import React from 'react';

const BrandLogo = ({ size = 'md', showText = true, className = '', textClassName = '' }) => {
  const sizeMap = {
    sm: { box: 'w-8 h-8', icon: 18, text: 'text-sm' },
    md: { box: 'w-9 h-9', icon: 20, text: 'text-base' },
    lg: { box: 'w-10 h-10', icon: 22, text: 'text-lg' },
  };

  const currentSize = sizeMap[size] || sizeMap.md;

  return (
    <div className={`flex items-center gap-2.5 group cursor-pointer select-none ${className}`}>
      {/* High-Tech CodeFolio Emblem */}
      <div
        className={`relative ${currentSize.box} rounded-xl bg-gradient-to-b from-surface-2 to-surface border border-line p-1 flex items-center justify-center transition-all duration-200 group-hover:border-accent group-hover:shadow-[0_0_16px_rgba(245,158,11,0.28)] shrink-0`}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
        >
          {/* Folio / Terminal Window Frame */}
          <rect
            x="5.5"
            y="5"
            width="21"
            height="22"
            rx="3"
            stroke="var(--line)"
            strokeWidth="1.5"
            fill="var(--surface-2)"
            fillOpacity="0.4"
          />

          {/* Window Header Bar */}
          <line x1="5.5" y1="11.5" x2="26.5" y2="11.5" stroke="var(--line)" strokeWidth="1" />

          {/* 3 Terminal Dots */}
          <circle cx="9" cy="8.25" r="1.2" fill="#f43f5e" />
          <circle cx="12.5" cy="8.25" r="1.2" fill="#f59e0b" />
          <circle cx="16" cy="8.25" r="1.2" fill="#10b981" />

          {/* Code Prompt > */}
          <path
            d="M10 16.5L13.5 19L10 21.5"
            stroke="var(--accent)"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Cursor Underscore _ */}
          <path
            d="M16 21.5H21"
            stroke="var(--text)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Brand Typography */}
      {showText && (
        <div className="flex items-center gap-1.5">
          <span className={`font-bold tracking-tight text-text ${currentSize.text} ${textClassName}`}>
            Code<span className="text-accent">Folio</span>
          </span>
          <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-surface-2 text-muted border border-line/80">
            DEV
          </span>
        </div>
      )}
    </div>
  );
};

export default BrandLogo;
