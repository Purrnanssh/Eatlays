import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Jump to the top on every page change, before the new page paints.
 * `instant` overrides the global smooth scrolling so the new page never
 * animates up from where the old one was left.
 */
// The app sets scroll positions itself (here, and when returning to the
// Minute Man aisle overview). Turn off the browser's own restoration so it
// doesn't jump the page on Back/Forward and fight those scrolls.
if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual';
}

const ScrollToTop = () => {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
};

export default ScrollToTop;
