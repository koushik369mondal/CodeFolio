import React from 'react';

const BrandLogo = ({
  size = 'md',
  showText = true,
  className = '',
  textClassName = '',
  imageOnly = false,
}) => {
  const sizeMap = {
    xs: { box: 'w-6 h-6', text: 'text-xs', rounded: 'rounded-md' },
    sm: { box: 'w-8 h-8', text: 'text-sm', rounded: 'rounded-lg' },
    md: { box: 'w-9 h-9', text: 'text-base', rounded: 'rounded-xl' },
    lg: { box: 'w-10 h-10', text: 'text-lg', rounded: 'rounded-xl' },
    xl: { box: 'w-12 h-12', text: 'text-xl', rounded: 'rounded-2xl' },
  };

  const currentSize = sizeMap[size] || sizeMap.md;

  if (imageOnly) {
    return (
      <div className={`relative ${currentSize.box} ${currentSize.rounded} overflow-hidden shadow-sm shrink-0 ${className}`}>
        <img
          src="/logo.png"
          alt="CodeFolio"
          className="w-full h-full object-cover select-none pointer-events-none"
          draggable={false}
        />
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2.5 group cursor-pointer select-none ${className}`}>
      {/* High-Tech CodeFolio Emblem with logo.png */}
      <div
        className={`relative ${currentSize.box} ${currentSize.rounded} bg-surface-2 border border-line/90 p-0.5 overflow-hidden flex items-center justify-center transition-all duration-200 group-hover:border-accent group-hover:shadow-[0_0_16px_rgba(245,158,11,0.28)] shrink-0`}
      >
        <img
          src="/logo.png"
          alt="CodeFolio"
          className="w-full h-full object-cover rounded-[7px] select-none pointer-events-none transition-transform duration-300 group-hover:scale-105"
          draggable={false}
        />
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

