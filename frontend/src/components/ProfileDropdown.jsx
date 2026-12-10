import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getRoleDisplayName } from '../config/navigation';
import { User as UserIcon, LogOut, ChevronDown } from 'lucide-react';

export const ProfileDropdown = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      setIsClosing(false);
    } else if (shouldRender) {
      setIsClosing(true);
      const timer = setTimeout(() => {
        setShouldRender(false);
        setIsClosing(false);
      }, 140);
      return () => clearTimeout(timer);
    }
  }, [isOpen, shouldRender]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleLogout = async () => {
    setIsOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="relative" ref={profileRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex items-center space-x-2 p-1.5 rounded-xl transition-colors duration-150 labloop-btn-interactive ${
          isOpen ? 'bg-slate-100' : 'hover:bg-slate-100/80'
        }`}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label="User account menu"
      >
        <div className="w-8 h-8 rounded-full bg-primary-600 text-white flex items-center justify-center font-bold text-xs uppercase shadow-2xs ring-2 ring-primary-100">
          {user?.name ? user.name.charAt(0) : 'U'}
        </div>
        <div className="hidden sm:block text-left max-w-[120px]">
          <span className="block text-xs font-semibold text-slate-800 truncate">
            {user?.name || 'Academic User'}
          </span>
          <span className="block text-[10px] uppercase font-bold text-primary-600 tracking-wider truncate">
            {user?.role || 'User'}
          </span>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-slate-600' : ''
          }`}
        />
      </button>

      {shouldRender && (
        <div
          role="menu"
          className={`absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-1.5 z-50 origin-top-right ${
            isClosing ? 'labloop-dropdown-exit' : 'labloop-dropdown-enter'
          }`}
        >
          <div className="px-4 py-3 border-b border-slate-100">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-900 truncate">
                {user?.name}
              </p>
              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-primary-50 text-primary-700 flex-shrink-0">
                {getRoleDisplayName(user?.role)}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate font-mono mt-0.5">
              {user?.email}
            </p>
            {user?.department?.name && (
              <p className="text-[11px] text-slate-500 mt-1 truncate font-medium">
                {user.department.name}
              </p>
            )}
          </div>

          <div className="py-1">
            <Link
              to="/profile"
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="flex items-center space-x-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors"
            >
              <UserIcon className="w-4 h-4 text-slate-400" />
              <span>My Profile</span>
            </Link>
          </div>

          <div className="border-t border-slate-100 my-1" />

          <div className="py-0.5">
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              className="w-full flex items-center space-x-2.5 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors text-left"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileDropdown;
