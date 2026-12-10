import React from 'react';

export const SkeletonBlock = ({ className = '' }) => (
  <div className={`labloop-skeleton rounded-xl ${className}`} aria-hidden="true" />
);

export const DashboardSkeleton = ({ kpiCount = 4 }) => {
  const colsClass =
    kpiCount === 3
      ? 'grid-cols-1 sm:grid-cols-3 gap-6'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6';

  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading dashboard">
      {/* Banner Skeleton */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 sm:p-8 shadow-2xs">
        <SkeletonBlock className="h-5 w-40 rounded-full mb-3" />
        <SkeletonBlock className="h-7 w-72 max-w-full mb-2" />
        <SkeletonBlock className="h-4 w-96 max-w-full" />
      </div>

      {/* KPI Cards Skeleton */}
      <div className={colsClass}>
        {Array.from({ length: kpiCount }).map((_, i) => (
          <div
            key={i}
            className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 p-5 shadow-2xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <SkeletonBlock className="h-3.5 w-28" />
              <SkeletonBlock className="h-10 w-10 rounded-xl" />
            </div>
            <SkeletonBlock className="h-8 w-20" />
            <SkeletonBlock className="h-3 w-36" />
          </div>
        ))}
      </div>

      {/* Content Grid Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[0, 1].map((col) => (
          <div
            key={col}
            className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 shadow-2xs space-y-4"
          >
            <div className="flex items-center justify-between">
              <SkeletonBlock className="h-5 w-48" />
              <SkeletonBlock className="h-4 w-16" />
            </div>
            {[0, 1, 2].map((row) => (
              <div key={row} className="py-2 flex items-center justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <SkeletonBlock className="h-4 w-48 max-w-full" />
                  <SkeletonBlock className="h-3 w-32" />
                </div>
                <SkeletonBlock className="h-6 w-20 rounded-full" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export const CardGridSkeleton = ({ count = 6, columns = 3 }) => {
  const gridClass =
    columns === 4
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
      : columns === 2
      ? 'grid-cols-1 md:grid-cols-2 gap-6'
      : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6';

  return (
    <div className={gridClass} aria-busy="true" aria-label="Loading cards">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 p-5 shadow-2xs space-y-3"
        >
          <div className="flex items-center justify-between">
            <SkeletonBlock className="h-5 w-24 rounded-md" />
            <SkeletonBlock className="h-5 w-20 rounded-full" />
          </div>
          <SkeletonBlock className="h-5 w-3/4" />
          <SkeletonBlock className="h-3.5 w-1/3" />
          <SkeletonBlock className="h-10 w-full" />
          <div className="pt-3 border-t border-slate-100 dark:border-slate-700 flex gap-2">
            <SkeletonBlock className="h-8 flex-1" />
            <SkeletonBlock className="h-8 flex-1" />
          </div>
        </div>
      ))}
    </div>
  );
};

export const TableSkeleton = ({ rows = 6 }) => (
  <div
    className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 shadow-2xs overflow-hidden"
    aria-busy="true"
    aria-label="Loading table"
  >
    <div className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200/80 dark:border-slate-700 px-4 py-3 grid grid-cols-6 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <SkeletonBlock key={i} className="h-3.5 w-20" />
      ))}
    </div>
    <div className="divide-y divide-slate-100 dark:divide-slate-700">
      {Array.from({ length: rows }).map((_, row) => (
        <div key={row} className="px-4 py-4 grid grid-cols-6 gap-4 items-center">
          <div className="col-span-2 space-y-1.5">
            <SkeletonBlock className="h-4 w-44 max-w-full" />
            <SkeletonBlock className="h-3 w-24" />
          </div>
          <SkeletonBlock className="h-5 w-20" />
          <SkeletonBlock className="h-4 w-28" />
          <SkeletonBlock className="h-5 w-16 rounded-full" />
          <SkeletonBlock className="h-7 w-20 ml-auto" />
        </div>
      ))}
    </div>
  </div>
);

export const ListSkeleton = ({ count = 4 }) => (
  <div className="space-y-4" aria-busy="true" aria-label="Loading list">
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 p-5 shadow-2xs space-y-2.5"
      >
        <div className="flex flex-wrap items-center gap-2">
          <SkeletonBlock className="h-4 w-48" />
          <SkeletonBlock className="h-5 w-20 rounded-full" />
          <SkeletonBlock className="h-5 w-24 rounded-full" />
        </div>
        <SkeletonBlock className="h-3.5 w-72 max-w-full" />
        <SkeletonBlock className="h-4 w-full" />
      </div>
    ))}
  </div>
);

export const AnalyticsSkeleton = () => (
  <div className="space-y-8" aria-busy="true" aria-label="Loading analytics">
    <DashboardSkeleton kpiCount={4} />
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {[0, 1].map((i) => (
        <div
          key={i}
          className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 shadow-2xs space-y-4"
        >
          <SkeletonBlock className="h-5 w-52" />
          <SkeletonBlock className="h-3.5 w-40" />
          <SkeletonBlock className="h-64 w-full rounded-2xl" />
        </div>
      ))}
    </div>
  </div>
);

export const DetailsSkeleton = () => (
  <div className="space-y-6" aria-busy="true" aria-label="Loading details">
    <SkeletonBlock className="h-4 w-40" />
    <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 sm:p-8 shadow-2xs space-y-4">
      <div className="flex gap-2">
        <SkeletonBlock className="h-5 w-24" />
        <SkeletonBlock className="h-5 w-20 rounded-full" />
      </div>
      <SkeletonBlock className="h-8 w-80 max-w-full" />
      <SkeletonBlock className="h-4 w-64 max-w-full" />
      <SkeletonBlock className="h-16 w-full" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-slate-700">
        {[0, 1, 2, 3].map((i) => (
          <SkeletonBlock key={i} className="h-20 rounded-2xl" />
        ))}
      </div>
    </div>
  </div>
);

export default {
  SkeletonBlock,
  DashboardSkeleton,
  CardGridSkeleton,
  TableSkeleton,
  ListSkeleton,
  AnalyticsSkeleton,
  DetailsSkeleton,
};
