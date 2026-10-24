import React, { useEffect } from 'react';

/**
 * Global smooth scroll provider using native high-performance browser scrolling.
 * Eliminates third-party wheel interception, ensuring mouse wheels, trackpads, and
 * code editors scroll naturally without lag, blocking, or hijacking.
 */
export function SmoothScrollProvider({ children }) {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Clean up any lingering Lenis instances, wheel event blockers, or classes
    try {
      if (window.__lenis) {
        window.__lenis.destroy?.();
        delete window.__lenis;
      }
      document.documentElement.classList.remove('lenis', 'lenis-smooth', 'lenis-scrolling', 'lenis-stopped');
      document.body.classList.remove('lenis', 'lenis-smooth', 'lenis-scrolling', 'lenis-stopped');
    } catch {
      // Ignored
    }

    // Enable native smooth scrolling on html element unless user prefers reduced motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.style.scrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';

    return () => {
      document.documentElement.style.scrollBehavior = 'auto';
    };
  }, []);

  return <>{children}</>;
}

/**
 * Programmatic smooth scrolling helper using native browser APIs.
 */
export const scrollToTop = (immediate = false) => {
  if (typeof window !== 'undefined') {
    window.scrollTo({
      top: 0,
      behavior: immediate ? 'auto' : 'smooth',
    });
  }
};

export default SmoothScrollProvider;

