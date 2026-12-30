import React from 'react';

const ProgressRing = ({
  value = 0,
  max = 100,
  size = 76,
  strokeWidth = 7,
  color = 'var(--accent-main, #6366f1)',
  label,
  sublabel,
}) => {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div className="flex items-center gap-3.5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-100 dark:text-slate-800"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-slate-900 dark:text-white">
          {pct}%
        </span>
      </div>
      {(label || sublabel) && (
        <div className="min-w-0">
          {label && (
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{label}</p>
          )}
          {sublabel && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{sublabel}</p>
          )}
        </div>
      )}
    </div>
  );
};

export default ProgressRing;
