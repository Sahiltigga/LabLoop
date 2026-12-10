import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathForRole } from '../config/navigation';
import NavigationLinks from './NavigationLinks';
import NotificationDropdown from './NotificationDropdown';
import ProfileDropdown from './ProfileDropdown';
import MobileNavigation from './MobileNavigation';
import ThemeToggle from './ThemeToggle';
import { Layers, Menu, X } from 'lucide-react';

export const TopNavbar = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const dashboardPath = getDashboardPathForRole(user?.role);

  // Close mobile navigation whenever the active route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  return (
    <>
      <header className="sticky top-0 z-40 h-16 w-full border-b border-slate-200/80 dark:border-slate-700/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md labloop-theme-surface">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-6">
          {/* Left: LabLoop Brand & Logo */}
          <Link
            to={dashboardPath}
            className="flex items-center space-x-3 flex-shrink-0 group focus-visible:outline-none min-w-[180px]"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600 text-white shadow-xs transition-transform duration-150 group-hover:scale-[1.03] flex-shrink-0">
              <Layers className="h-5 w-5" />
            </div>
            <div className="leading-tight min-w-0">
              <span className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight truncate block">
                Lab<span className="text-primary-600 dark:text-primary-400">Loop</span>
              </span>
              <span className="hidden sm:block text-[10px] font-medium text-slate-400 dark:text-slate-400 tracking-wide truncate block">
                Resource Platform
              </span>
            </div>
          </Link>

          {/* Center: Desktop Role-Based Navigation */}
          <div className="flex-1 flex justify-center min-w-0 lg:mx-4">
            <NavigationLinks role={user?.role} />
          </div>

          {/* Right: Theme Toggle, Notifications, Profile & Mobile Toggle */}
          <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0">
            <ThemeToggle />
            <NotificationDropdown />
            <ProfileDropdown />

            {/* Mobile / Tablet Hamburger Button */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors labloop-btn-interactive"
              aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Responsive Slide-Down Mobile/Tablet Navigation */}
      <MobileNavigation
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />
    </>
  );
};

export default TopNavbar;
