import React from 'react';
import { Loader2 } from 'lucide-react';

const LoadingSpinner = ({ label = 'Loading...', fullScreen = false, size = 'md' }) => {
  const iconSize = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-8 w-8' : 'h-6 w-6';

  if (fullScreen) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950">
        <Loader2 className="h-9 w-9 animate-spin text-indigo-600 dark:text-indigo-400" />
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">{label}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-2.5 py-12 text-slate-500 dark:text-slate-400">
      <Loader2 className={`${iconSize} animate-spin text-indigo-600 dark:text-indigo-400`} />
      {label && <p className="text-sm">{label}</p>}
    </div>
  );
};

export default LoadingSpinner;
