import React from 'react';

/**
 * Highlight: ChaiUI signature cream phrase (one per paragraph).
 * Renders in Montserrat font with warm highlight cream in dark mode.
 */
export const Highlight = ({ children, className = '' }) => {
  return (
    <span className={`font-medium tracking-tight text-accent ${className}`}>
      {children}
    </span>
  );
};

export default Highlight;
