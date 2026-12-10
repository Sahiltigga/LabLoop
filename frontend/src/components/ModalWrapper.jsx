import React, { useEffect, useState } from 'react';

/**
 * Shared accessible modal wrapper with smooth backdrop fade and content
 * scale/opacity enter & exit animations, Escape key handling, and optional
 * backdrop click dismissal.
 */
export const ModalWrapper = ({
  isOpen,
  onClose,
  children,
  maxWidthClass = 'max-w-lg',
  disableClose = false,
  ariaLabel,
}) => {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isClosing, setIsClosing] = useState(false);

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
    if (!isOpen || disableClose) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, disableClose, onClose]);

  if (!shouldRender) return null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && !disableClose) {
      onClose?.();
    }
  };

  return (
    <div
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      className={`fixed inset-0 z-50 overflow-y-auto bg-slate-900/55 dark:bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 ${
        isClosing ? 'labloop-backdrop-exit' : 'labloop-backdrop-enter'
      }`}
    >
      <div
        className={`bg-white dark:bg-slate-800 w-full ${maxWidthClass} rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden labloop-theme-surface ${
          isClosing ? 'labloop-dropdown-exit' : 'labloop-dropdown-enter'
        }`}
      >
        {children}
      </div>
    </div>
  );
};

export default ModalWrapper;
