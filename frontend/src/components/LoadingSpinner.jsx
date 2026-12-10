import React from 'react';

export const LoadingSpinner = ({ message = 'Loading data...', size = 'medium' }) => {
  const sizeClasses = {
    small: 'w-5 h-5 border-2',
    medium: 'w-8 h-8 border-3',
    large: 'w-12 h-12 border-4',
  };

  return (
    <div className="flex flex-col items-center justify-center p-6 space-y-3">
      <div
        className={`${sizeClasses[size]} border-blue-200 dark:border-slate-700 border-t-primary-600 dark:border-t-primary-400 rounded-full animate-spin`}
      />
      {message && (
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          {message}
        </p>
      )}
    </div>
  );
};

export default LoadingSpinner;

