import React from 'react';

/**
 * Backdrop: ChaiUI background with subtle warm hexagon glow and bottom fade mask.
 */
export const Backdrop = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-[1440px] h-[640px] -z-10 overflow-hidden select-none"
      style={{
        maskImage: 'linear-gradient(to bottom, #000 50%, transparent 100%)',
        WebkitMaskImage: 'linear-gradient(to bottom, #000 50%, transparent 100%)',
      }}
    >
      {/* Subtle warm glow at top */}
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[720px] h-[360px] rounded-full bg-amber-600/[0.04] blur-[120px]" />
      <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-[380px] h-[200px] rounded-full bg-orange-500/[0.03] blur-[80px]" />

      {/* Chai subtle geometric grid */}
      <svg
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[1280px] h-[520px] opacity-[0.03] dark:opacity-[0.035] text-neutral-900 dark:text-amber-100"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 1280 520"
      >
        <defs>
          <pattern id="chai-grid-pattern" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="currentColor" strokeWidth="0.75" />
          </pattern>
        </defs>
        <rect width="1280" height="520" fill="url(#chai-grid-pattern)" />
      </svg>
    </div>
  );
};

export default Backdrop;
