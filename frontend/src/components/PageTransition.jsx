import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Wraps routed page content with a subtle, GPU-accelerated entry transition
 * (opacity 0 -> 1, translateY 8px -> 0, 220ms) and resets scroll position
 * on route pathname changes. Respects prefers-reduced-motion via CSS.
 */
export const PageTransition = ({ children, className = '' }) => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);

  return (
    <div key={pathname} className={`labloop-page-enter ${className}`}>
      {children}
    </div>
  );
};

export default PageTransition;
