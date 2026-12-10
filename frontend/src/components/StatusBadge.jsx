import React from 'react';

export const StatusBadge = ({ status, type = 'default' }) => {
  const getBadgeStyle = (val) => {
    switch (val) {
      case 'Available':
      case 'Approved':
      case 'Completed':
      case 'Active':
      case 'Excellent':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';

      case 'Partially Available':
      case 'Checked-Out':
      case 'In Progress':
      case 'Good':
        return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30';

      case 'Pending':
      case 'Reported':
      case 'Assigned':
      case 'Awaiting Inspection':
      case 'Fair':
      case 'Medium':
        return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';

      case 'Under Maintenance':
      case 'Needs Maintenance':
      case 'High':
      case 'Critical':
      case 'Poor':
        return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30';

      case 'Fully Booked':
      case 'Unavailable':
      case 'Rejected':
      case 'Cancelled':
      case 'Retired':
      case 'Inactive':
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-700/60 dark:text-slate-300 dark:border-slate-600';
    }
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border shadow-xs ${getBadgeStyle(
        status
      )}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
          ['Available', 'Approved', 'Completed'].includes(status)
            ? 'bg-emerald-500'
            : ['Under Maintenance', 'Critical', 'Rejected'].includes(status)
            ? 'bg-rose-500'
            : ['Pending', 'Reported', 'Assigned'].includes(status)
            ? 'bg-amber-500'
            : 'bg-blue-500'
        }`}
      />
      {status}
    </span>
  );
};

export default StatusBadge;

