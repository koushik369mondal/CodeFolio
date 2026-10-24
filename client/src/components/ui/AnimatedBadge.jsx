import React from 'react';

/**
 * AnimatedBadge: ChaiUI signature animated badge with a subtle 1px rotating orange glint.
 */
export const AnimatedBadge = ({ children, className = '' }) => {
  return (
    <span className={`relative inline-flex w-fit overflow-hidden rounded-full p-px ${className}`}>
      <span
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 h-5 w-[320px] rounded-full bg-gradient-to-r from-transparent via-transparent to-orange-500 motion-safe:animate-[chai-spin_4s_linear_infinite]"
        style={{ transform: 'translate(-50%,-50%)' }}
      />
      <span className="relative z-10 rounded-full bg-neutral-100 px-3.5 py-1 text-xs font-medium text-neutral-800 dark:bg-stone-900 dark:text-neutral-100 flex items-center gap-1.5">
        {children}
      </span>
    </span>
  );
};

export default AnimatedBadge;
