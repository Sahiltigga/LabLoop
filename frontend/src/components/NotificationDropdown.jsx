import React, { useState, useRef, useEffect } from 'react';
import { useNotifications } from '../context/NotificationContext';
import { Bell, CheckCheck, X, Clock } from 'lucide-react';

export const NotificationDropdown = ({ isOpen: controlledOpen, onClose: controlledOnClose }) => {
  const { notifications, unreadCount, markAsRead, markAllAsRead, loading } =
    useNotifications();

  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;

  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isClosing, setIsClosing] = useState(false);
  const containerRef = useRef(null);

  const closeMenu = () => {
    if (isControlled) {
      controlledOnClose?.();
    } else {
      setInternalOpen(false);
    }
  };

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
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        closeMenu();
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeMenu();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // If used purely as a controlled panel (legacy NotificationPanel usage)
  if (isControlled) {
    if (!shouldRender) return null;
    return (
      <div
        role="dialog"
        aria-label="Notifications"
        className={`absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200/90 z-50 overflow-hidden origin-top-right ${
          isClosing ? 'labloop-dropdown-exit' : 'labloop-dropdown-enter'
        }`}
      >
        <NotificationListContent
          notifications={notifications}
          unreadCount={unreadCount}
          markAsRead={markAsRead}
          markAllAsRead={markAllAsRead}
          loading={loading}
          onClose={closeMenu}
        />
      </div>
    );
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setInternalOpen((prev) => !prev)}
        className={`relative p-2 rounded-xl transition-colors duration-150 labloop-btn-interactive ${
          isOpen
            ? 'bg-slate-100 text-slate-900'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
        }`}
        aria-label="View notifications"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-primary-600 text-[10px] font-bold text-white ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {shouldRender && (
        <div
          role="dialog"
          aria-label="Notifications"
          className={`absolute right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-xl border border-slate-200/90 z-50 overflow-hidden origin-top-right ${
            isClosing ? 'labloop-dropdown-exit' : 'labloop-dropdown-enter'
          }`}
        >
          <NotificationListContent
            notifications={notifications}
            unreadCount={unreadCount}
            markAsRead={markAsRead}
            markAllAsRead={markAllAsRead}
            loading={loading}
            onClose={closeMenu}
          />
        </div>
      )}
    </div>
  );
};

const NotificationListContent = ({
  notifications,
  unreadCount,
  markAsRead,
  markAllAsRead,
  loading,
  onClose,
}) => (
  <>
    {/* Header */}
    <div className="px-4 py-3 bg-slate-50/90 border-b border-slate-100 flex items-center justify-between">
      <div className="flex items-center space-x-2">
        <Bell className="w-4 h-4 text-primary-600" />
        <h4 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
          Notifications
        </h4>
        {unreadCount > 0 && (
          <span className="px-1.5 py-0.5 text-[10px] font-bold bg-primary-600 text-white rounded-full">
            {unreadCount}
          </span>
        )}
      </div>
      <div className="flex items-center space-x-2">
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllAsRead}
            className="text-[11px] font-medium text-primary-600 hover:text-primary-700 flex items-center space-x-1 transition-colors"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Mark all read</span>
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-200/60 transition-colors"
          aria-label="Close notifications"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>

    {/* List */}
    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
      {loading && (
        <p className="p-4 text-xs text-center text-slate-400">
          Updating notifications...
        </p>
      )}

      {!loading && notifications.length === 0 && (
        <div className="p-8 text-center text-xs text-slate-400">
          No notifications at this time.
        </div>
      )}

      {!loading &&
        notifications.map((n) => (
          <div
            key={n._id}
            onClick={() => !n.isRead && markAsRead(n._id)}
            className={`p-3.5 text-xs transition-colors cursor-pointer ${
              n.isRead
                ? 'bg-white hover:bg-slate-50'
                : 'bg-primary-50/45 hover:bg-primary-50/80'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {!n.isRead && (
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-primary-600 flex-shrink-0"
                    aria-label="Unread"
                  />
                )}
                <h5
                  className={`truncate ${
                    n.isRead ? 'font-medium text-slate-800' : 'font-semibold text-slate-900'
                  }`}
                >
                  {n.title}
                </h5>
              </div>
              <span className="text-[10px] text-slate-400 flex items-center space-x-1 flex-shrink-0">
                <Clock className="w-3 h-3" />
                <span>
                  {new Date(n.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </span>
            </div>
            <p className="mt-1 text-slate-600 leading-relaxed text-[11px]">
              {n.message}
            </p>
          </div>
        ))}
    </div>
  </>
);

export default NotificationDropdown;
