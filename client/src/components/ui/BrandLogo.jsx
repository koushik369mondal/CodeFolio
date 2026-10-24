import React from 'react';

/**
 * ChaiUI BrandLogo
 * Wordmark rendered in Onest (font-brand) with subtle orange dot accent.
 */
const BrandLogo = ({
  size = 'md',
  showText = true,
  className = '',
  textClassName = '',
  imageOnly = false,
}) => {
  const sizeMap = {
    xs: { box: 'w-6 h-6', text: 'text-sm', rounded: 'rounded-md' },
    sm: { box: 'w-7 h-7', text: 'text-base', rounded: 'rounded-lg' },
    md: { box: 'w-8 h-8', text: 'text-lg', rounded: 'rounded-lg' },
    lg: { box: 'w-9 h-9', text: 'text-xl', rounded: 'rounded-xl' },
    xl: { box: 'w-11 h-11', text: 'text-2xl', rounded: 'rounded-xl' },
  };

  const currentSize = sizeMap[size] || sizeMap.md;

  if (imageOnly) {
    return (
      <div className={`relative ${currentSize.box} ${currentSize.rounded} overflow-hidden shrink-0 ${className}`}>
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
      <div
        className={`relative ${currentSize.box} ${currentSize.rounded} bg-neutral-900 border border-card-edge overflow-hidden flex items-center justify-center transition-opacity duration-200 group-hover:opacity-100 opacity-90 shrink-0`}
      >
        <img
          src="/logo.png"
          alt="CodeFolio"
          className="w-full h-full object-cover select-none pointer-events-none"
          draggable={false}
        />
      </div>

      {showText && (
        <div className="flex items-center gap-1.5">
          <span className={`font-brand font-medium tracking-tight text-foreground ${currentSize.text} ${textClassName}`}>
            codefolio<span className="text-orange-500 font-bold ml-0.5">.</span>
          </span>
        </div>
      )}
    </div>
  );
};

export default BrandLogo;
