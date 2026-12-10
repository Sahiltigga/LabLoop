import React from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import { Calendar, Eye, Wrench } from 'lucide-react';

export const EquipmentTable = ({
  equipment = [],
  onBook,
  onReportFault,
}) => {
  if (equipment.length === 0) {
    return (
      <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
        <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
          No equipment records matched your search or filters.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 shadow-2xs labloop-card-enter labloop-theme-surface">
      <table className="w-full text-left text-xs sm:text-sm text-slate-600 dark:text-slate-300">
        <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-slate-700 text-[11px] uppercase font-semibold text-slate-500 dark:text-slate-400 tracking-wider">
          <tr>
            <th className="py-3 px-4">Equipment & Code</th>
            <th className="py-3 px-4">Category</th>
            <th className="py-3 px-4">Department & Lab</th>
            <th className="py-3 px-4 text-center">Available / Total</th>
            <th className="py-3 px-4">Condition</th>
            <th className="py-3 px-4">Status</th>
            <th className="py-3 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-700/80">
          {equipment.map((item) => {
            const isUsable =
              ['Available', 'Partially Available'].includes(item.status) &&
              item.availableQuantity > 0;

            return (
              <tr key={item._id} className="hover:bg-slate-50/90 dark:hover:bg-slate-700/40 transition-colors duration-150">
                <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                  <Link
                    to={`/equipment/${item._id}`}
                    className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors font-semibold block"
                  >
                    {item.name}
                  </Link>
                  <span className="text-slate-400 dark:text-slate-400 font-mono text-xs">
                    {item.equipmentCode}
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  <span className="inline-flex px-2 py-0.5 rounded text-xs bg-slate-100 dark:bg-slate-700/80 text-slate-700 dark:text-slate-200">
                    {item.category}
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  <div className="font-medium text-slate-800 dark:text-slate-200">
                    {item.department?.name || 'Department'}
                  </div>
                  <div className="text-xs text-slate-400 dark:text-slate-400">
                    {item.laboratory?.name || 'Lab'}
                  </div>
                </td>
                <td className="py-3.5 px-4 text-center font-medium">
                  <span
                    className={
                      item.availableQuantity > 0
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-slate-400 dark:text-slate-500'
                    }
                  >
                    {item.availableQuantity}
                  </span>
                  <span className="text-slate-400 dark:text-slate-400"> / {item.quantity}</span>
                </td>
                <td className="py-3.5 px-4">
                  <StatusBadge status={item.condition} />
                </td>
                <td className="py-3.5 px-4">
                  <StatusBadge status={item.status} />
                </td>
                <td className="py-3.5 px-4 text-right">
                  <div className="inline-flex items-center space-x-2">
                    <Link
                      to={`/equipment/${item._id}`}
                      className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-500/15 rounded-lg transition-colors"
                      title="View Details"
                    >
                      <Eye className="w-4 h-4" />
                    </Link>
                    {onBook && (
                      <button
                        onClick={() => onBook(item)}
                        disabled={!isUsable}
                        className={`p-1.5 rounded-lg transition-colors ${
                          isUsable
                            ? 'text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-500/15'
                            : 'text-slate-300 dark:text-slate-600 cursor-not-allowed'
                        }`}
                        title="Book Equipment"
                      >
                        <Calendar className="w-4 h-4" />
                      </button>
                    )}
                    {onReportFault && (
                      <button
                        onClick={() => onReportFault(item)}
                        className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 rounded-lg transition-colors"
                        title="Report Fault"
                      >
                        <Wrench className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default EquipmentTable;

