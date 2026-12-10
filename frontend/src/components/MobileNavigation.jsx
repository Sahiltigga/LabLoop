import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getNavItemsForRole,
  getRoleDisplayName,
  isNavItemActive,
} from '../config/navigation';
import { User as UserIcon, LogOut } from 'lucide-react';

export const MobileNavigation = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isClosing, setIsClosing] = useState(false);

  const navItems = getNavItemsForRole(user?.role);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      setIsClosing(false);
    } else if (shouldRender) {
      setIsClosing(true);
      const timer = setTimeout(() => {
        setShouldRender(false);
        setIsClosing(false);
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [isOpen, shouldRender]);

  // Close mobile menu on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!shouldRender) return null;

  const handleLogout = async () => {
    onClose();
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="lg:hidden">
      {/* Subtle Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 top-16 z-30 bg-slate-900/30 dark:bg-slate-950/60 backdrop-blur-[2px] ${
          isClosing ? 'labloop-backdrop-exit' : 'labloop-backdrop-enter'
        }`}
      />

      {/* Slide-Down Panel */}
      <div
        role="navigation"
        aria-label="Mobile navigation"
        className={`fixed top-16 left-0 right-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-200/90 dark:border-slate-700/80 shadow-lg max-h-[calc(100vh-4rem)] overflow-y-auto labloop-theme-surface ${
          isClosing ? 'labloop-dropdown-exit' : 'labloop-slide-down'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-3">
          {/* User / Role Context Header */}
          <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between">
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400">
                {getRoleDisplayName(user?.role)}
              </span>
              <span className="block text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {user?.department?.name || 'Central Administration'}
              </span>
            </div>
            <span className="text-[11px] text-slate-400 dark:text-slate-400 font-mono truncate ml-2">
              {user?.email}
            </span>
          </div>

          {/* Role-based Nav Items */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(item, pathname);

              return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  onClick={onClose}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                    active
                      ? 'bg-primary-50 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300 font-semibold border border-primary-200/70 dark:border-primary-500/30'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 ${
                      active ? 'text-primary-600 dark:text-primary-400' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  <span className="truncate">{item.fullLabel}</span>
                </NavLink>
              );
            })}
          </div>

          {/* Profile & Sign Out Actions */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <NavLink
              to="/profile"
              onClick={onClose}
              className={`flex-1 flex items-center justify-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                pathname === '/profile'
                  ? 'bg-primary-50 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300 font-semibold border border-primary-200/70 dark:border-primary-500/30'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/70 dark:border-slate-700'
              }`}
            >
              <UserIcon className="w-4 h-4" />
              <span>My Profile</span>
            </NavLink>

            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 flex items-center justify-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 border border-rose-200/70 dark:border-rose-500/30 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MobileNavigation;
