import React from 'react';

export const SkeletonBlock = ({ className = '' }) => (
  <div className={`animate-pulse rounded-xl bg-slate-200/80 dark:bg-slate-800 ${className}`} />
);

export const SkeletonStatCards = ({ count = 5 }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="card p-5 space-y-3">
        <SkeletonBlock className="h-10 w-10 rounded-xl" />
        <SkeletonBlock className="h-7 w-16" />
        <SkeletonBlock className="h-4 w-24" />
        <SkeletonBlock className="h-3 w-20" />
      </div>
    ))}
  </div>
);

export const DashboardSkeleton = () => (
  <div className="space-y-6">
    <SkeletonBlock className="h-36 w-full rounded-2xl" />
    <div className="flex flex-wrap gap-2.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <SkeletonBlock key={i} className="h-9 w-32 rounded-xl" />
      ))}
    </div>
    <SkeletonStatCards count={5} />
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <SkeletonBlock key={i} className="h-20 w-full rounded-2xl" />
      ))}
    </div>
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <SkeletonBlock className="h-80 w-full rounded-2xl lg:col-span-2" />
      <SkeletonBlock className="h-80 w-full rounded-2xl" />
    </div>
  </div>
);

export const CardGridSkeleton = ({ count = 6 }) => (
  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <SkeletonBlock className="h-10 w-10" />
          <SkeletonBlock className="h-5 w-16 rounded-full" />
        </div>
        <SkeletonBlock className="h-5 w-3/4" />
        <SkeletonBlock className="h-3 w-full" />
        <SkeletonBlock className="h-3 w-2/3" />
      </div>
    ))}
  </div>
);
