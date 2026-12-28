import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react';
import toast from 'react-hot-toast';

const PRESETS = [
  { key: 'focus', label: 'Focus', minutes: 25 },
  { key: 'short', label: 'Short Break', minutes: 5 },
  { key: 'long', label: 'Long Break', minutes: 15 },
];

const PomodoroWidget = () => {
  const [presetKey, setPresetKey] = useState('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          const label = PRESETS.find((p) => p.key === presetKey)?.label || 'Timer';
          toast.success(`${label} completed!`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, presetKey]);

  const selectPreset = (preset) => {
    setRunning(false);
    setPresetKey(preset.key);
    setSecondsLeft(preset.minutes * 60);
  };

  const reset = () => {
    const preset = PRESETS.find((p) => p.key === presetKey) || PRESETS[0];
    setRunning(false);
    setSecondsLeft(preset.minutes * 60);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
      <div className="flex items-center gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
          <Timer className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">Pomodoro Sprint</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => selectPreset(p)}
                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                  presetKey === p.key
                    ? 'bg-amber-500 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {p.label} ({p.minutes}m)
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
          {mins}:{secs}
        </span>
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="btn-secondary px-3 py-2"
          aria-label={running ? 'Pause pomodoro' : 'Start pomodoro'}
        >
          {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={reset}
          className="btn-secondary px-3 py-2"
          aria-label="Reset pomodoro"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

export default PomodoroWidget;
