import React from 'react';

const PageHeader = ({ icon: Icon, title, subtitle, actions }) => (
  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
    <div className="flex items-start gap-3.5">
      {Icon && (
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
          style={{
            background:
              'linear-gradient(135deg, var(--accent-from, #4f46e5), var(--accent-to, #2563eb))',
          }}
        >
          <Icon className="h-5 w-5" />
        </div>
      )}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
        )}
      </div>
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export default PageHeader;
