import React, { useRef, useState, useLayoutEffect, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { getNavItemsForRole, isNavItemActive } from '../config/navigation';

export const NavigationLinks = ({ role }) => {
  const { pathname } = useLocation();
  const navItems = getNavItemsForRole(role);

  const containerRef = useRef(null);
  const itemRefs = useRef([]);
  const hasMeasuredRef = useRef(false);

  const [indicator, setIndicator] = useState({
    left: 0,
    width: 0,
    visible: false,
    animate: false,
  });

  const activeIndex = navItems.findIndex((item) => isNavItemActive(item, pathname));

  const updateIndicator = (animateTransition) => {
    const containerEl = containerRef.current;
    const activeEl = activeIndex >= 0 ? itemRefs.current[activeIndex] : null;

    if (!containerEl || !activeEl) {
      setIndicator((prev) => ({ ...prev, visible: false }));
      return;
    }

    const left = activeEl.offsetLeft;
    const width = activeEl.offsetWidth;

    setIndicator({
      left,
      width,
      visible: true,
      animate: animateTransition,
    });
  };

  useLayoutEffect(() => {
    const shouldAnimate = hasMeasuredRef.current;
    updateIndicator(shouldAnimate);
    hasMeasuredRef.current = true;
  }, [activeIndex, pathname, role, navItems.length]);

  useEffect(() => {
    const containerEl = containerRef.current;
    if (!containerEl || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      updateIndicator(false);
    });
    observer.observe(containerEl);
    return () => observer.disconnect();
  }, [activeIndex, navItems.length]);

  return (
    <nav
      ref={containerRef}
      aria-label="Primary navigation"
      className="relative hidden lg:flex items-center gap-0.5 xl:gap-1 rounded-xl p-1 bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 labloop-theme-surface"
    >
      {/* Smooth sliding active pill indicator */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-1 bottom-1 left-0 rounded-lg bg-white dark:bg-slate-700/90 shadow-2xs border border-slate-200/80 dark:border-slate-600/80 ${
          indicator.animate
            ? 'transition-[transform,width,opacity] duration-240 ease-[cubic-bezier(0.22,1,0.36,1)]'
            : ''
        } ${indicator.visible ? 'opacity-100' : 'opacity-0'}`}
        style={{
          width: `${indicator.width}px`,
          transform: `translate3d(${indicator.left}px, 0, 0)`,
        }}
      />

      {navItems.map((item, idx) => {
        const Icon = item.icon;
        const active = isNavItemActive(item, pathname);

        return (
          <NavLink
            key={item.id}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            to={item.path}
            title={item.fullLabel}
            aria-current={active ? 'page' : undefined}
            className={`relative z-10 inline-flex items-center gap-1.5 rounded-lg px-2.5 xl:px-3 py-1.5 text-xs xl:text-[13px] whitespace-nowrap transition-colors duration-150 ${
              active
                ? 'font-semibold text-primary-700 dark:text-primary-300'
                : item.accent
                ? 'font-medium text-primary-600/90 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 hover:bg-white/60 dark:hover:bg-slate-700/50'
                : 'font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/60 dark:hover:bg-slate-700/50'
            }`}
          >
            <Icon
              className={`w-3.5 h-3.5 xl:w-4 xl:h-4 flex-shrink-0 transition-colors duration-150 ${
                active
                  ? 'text-primary-600 dark:text-primary-400'
                  : item.accent
                  ? 'text-primary-500 dark:text-primary-400'
                  : 'text-slate-400 dark:text-slate-400'
              }`}
            />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};

export default NavigationLinks;
