import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Clock,
  Download,
  Pause,
  Play,
  Plus,
  Square,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import toast from 'react-hot-toast';
import api, { getApiError } from '../api/client';
import { useTimer } from '../context/TimerContext';
import { useTheme } from '../context/ThemeContext';
import { formatClock, formatDateTime, formatDuration, toDateInputValue } from '../utils/format';
import { downloadCsv } from '../utils/exportCsv';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import PomodoroWidget from '../components/PomodoroWidget';

const WORK_CATEGORIES = ['Study', 'Coding', 'Project', 'Personal', 'Other'];
const PIE_COLORS = ['#6366f1', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b'];

const WorkTrackerPage = () => {
  const { isDark } = useTheme();
  const {
    activeSession,
    elapsedSeconds,
    loading: timerBusy,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    updateActiveDetails,
  } = useTimer();

  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Study');
  const [filterCat, setFilterCat] = useState('All');

  const [historyData, setHistoryData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [dailyGoalHours, setDailyGoalHours] = useState(() => {
    const saved = Number(localStorage.getItem('pms_daily_work_goal_hours'));
    return saved > 0 ? saved : 4;
  });

  const [manualOpen, setManualOpen] = useState(false);
  const [manualSaving, setManualSaving] = useState(false);
  const [manualForm, setManualForm] = useState({
    description: '',
    category: 'Study',
    durationMinutes: 45,
    sessionDate: toDateInputValue(),
  });

  // Sync local form fields when activeSession loads/changes
  useEffect(() => {
    if (activeSession) {
      setDescription(activeSession.description || '');
      setCategory(activeSession.category || 'Study');
    }
  }, [activeSession?._id]);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/work/history', {
        params: { category: filterCat !== 'All' ? filterCat : undefined },
      });
      setHistoryData(res.data);
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load work history.'));
    } finally {
      setLoading(false);
    }
  }, [filterCat]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleStart = async () => {
    try {
      await startTimer({
        description: description.trim() || `${category} Session`,
        category,
      });
    } catch {
      // handled in context
    }
  };

  const handleStop = async () => {
    try {
      await stopTimer({
        description: description.trim() || activeSession?.description,
        category,
      });
      setDescription('');
      fetchHistory();
    } catch {
      // handled in context
    }
  };

  const handleDetailsBlur = () => {
    if (activeSession) {
      updateActiveDetails({
        description: description.trim() || activeSession.description,
        category,
      });
    }
  };

  const handleGoalChange = (val) => {
    const num = Math.max(0.5, Math.min(24, Number(val) || 4));
    setDailyGoalHours(num);
    localStorage.setItem('pms_daily_work_goal_hours', String(num));
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    setManualSaving(true);
    try {
      await api.post('/work/manual', {
        description: manualForm.description.trim(),
        category: manualForm.category,
        durationMinutes: Number(manualForm.durationMinutes),
        sessionDate: manualForm.sessionDate,
      });
      toast.success('Manual session logged!');
      setManualOpen(false);
      setManualForm({
        description: '',
        category: 'Study',
        durationMinutes: 45,
        sessionDate: toDateInputValue(),
      });
      fetchHistory();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to log manual session.'));
    } finally {
      setManualSaving(false);
    }
  };

  const handleExportCsv = () => {
    const sessions = historyData?.sessions || [];
    if (!sessions.length) {
      toast.error('No work sessions to export.');
      return;
    }
    downloadCsv(
      `pms-work-history-${toDateInputValue()}.csv`,
      ['Description', 'Category', 'Started', 'Ended', 'Duration (min)'],
      sessions.map((s) => [
        s.description,
        s.category,
        s.startTime ? new Date(s.startTime).toISOString() : '',
        s.endTime ? new Date(s.endTime).toISOString() : '',
        ((s.durationSeconds || 0) / 60).toFixed(1),
      ])
    );
    toast.success('Work history exported to CSV.');
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/work/${deleteTarget._id}`);
      toast.success('Work session deleted.');
      setDeleteTarget(null);
      fetchHistory();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to delete session.'));
    } finally {
      setDeleting(false);
    }
  };

  const stats = historyData?.stats || {
    todaySeconds: 0,
    weekSeconds: 0,
    totalSeconds: 0,
    totalSessions: 0,
    averageSeconds: 0,
  };

  const goalPct = Math.min(100, Math.round((stats.todaySeconds / (dailyGoalHours * 3600)) * 100));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Work Time Tracker
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Track focused work sessions accurately — your timer keeps running even if you refresh.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExportCsv} className="btn-secondary">
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button type="button" onClick={() => setManualOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" />
            Log Manual
          </button>
        </div>
      </div>

      {/* Daily Focus Goal */}
      <div className="card p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <Target className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Daily Focus Goal — {goalPct}% complete
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatDuration(stats.todaySeconds)} logged today out of {dailyGoalHours}h target
              </p>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            Target (hrs):
            <input
              type="number"
              min={0.5}
              max={24}
              step={0.5}
              value={dailyGoalHours}
              onChange={(e) => handleGoalChange(e.target.value)}
              className="input w-20 py-1.5 text-xs"
            />
          </label>
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              goalPct >= 100
                ? 'bg-emerald-500'
                : 'bg-gradient-to-r from-indigo-600 to-blue-500'
            }`}
            style={{ width: `${goalPct}%` }}
          />
        </div>
      </div>

      {/* Pomodoro Focus Mode */}
      <PomodoroWidget />

      {/* Live Timer Card */}
      <div className="card overflow-hidden">
        <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12 lg:items-center">
          <div className="flex flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 px-6 py-8 text-center text-white lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <span
                className={`h-2 w-2 rounded-full ${
                  activeSession?.status === 'running'
                    ? 'animate-pulse bg-emerald-300'
                    : activeSession?.status === 'paused'
                    ? 'bg-amber-300'
                    : 'bg-white/60'
                }`}
              />
              {activeSession?.status === 'running'
                ? 'Running'
                : activeSession?.status === 'paused'
                ? 'Paused'
                : 'Ready'}
            </span>

            <p className="mt-4 font-mono text-5xl font-bold tabular-nums tracking-tight sm:text-6xl">
              {formatClock(elapsedSeconds)}
            </p>
            <p className="mt-2 text-xs text-indigo-100">
              {activeSession
                ? `Started ${formatDateTime(activeSession.startTime)}`
                : 'Press start to begin tracking'}
            </p>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <div>
              <label className="label" htmlFor="work-desc">
                What are you working on?
              </label>
              <input
                id="work-desc"
                type="text"
                placeholder="e.g., Building REST APIs, Studying DSA, Client project..."
                className="input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onBlur={handleDetailsBlur}
              />
            </div>

            <div>
              <label className="label">Category</label>
              <div className="flex flex-wrap gap-2">
                {WORK_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat);
                      if (activeSession) {
                        updateActiveDetails({
                          description: description.trim() || activeSession.description,
                          category: cat,
                        });
                      }
                    }}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                      category === cat
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              {!activeSession && (
                <button
                  type="button"
                  onClick={handleStart}
                  disabled={timerBusy}
                  className="btn-primary px-6 py-3"
                >
                  <Play className="h-4 w-4" />
                  Start Timer
                </button>
              )}

              {activeSession?.status === 'running' && (
                <button
                  type="button"
                  onClick={pauseTimer}
                  disabled={timerBusy}
                  className="btn-secondary px-6 py-3"
                >
                  <Pause className="h-4 w-4" />
                  Pause
                </button>
              )}

              {activeSession?.status === 'paused' && (
                <button
                  type="button"
                  onClick={resumeTimer}
                  disabled={timerBusy}
                  className="btn-primary px-6 py-3"
                >
                  <Play className="h-4 w-4" />
                  Resume
                </button>
              )}

              {activeSession && (
                <button
                  type="button"
                  onClick={handleStop}
                  disabled={timerBusy}
                  className="btn-danger px-6 py-3"
                >
                  <Square className="h-4 w-4" />
                  Stop & Save
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <Clock className="h-4 w-4 text-indigo-500" />
            Today
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {formatDuration(stats.todaySeconds)}
          </p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <TrendingUp className="h-4 w-4 text-blue-500" />
            Last 7 Days
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {formatDuration(stats.weekSeconds)}
          </p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <BarChart3 className="h-4 w-4 text-emerald-500" />
            Total Logged
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {(stats.totalSeconds / 3600).toFixed(1)}h
          </p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <Clock className="h-4 w-4 text-violet-500" />
            Avg Session ({stats.totalSessions})
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {formatDuration(stats.averageSeconds)}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <h2 className="mb-1 text-base font-semibold text-slate-900 dark:text-white">
            Weekly Working Hours
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Hours completed per day over the last 7 days
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={historyData?.dailyChart || []}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={isDark ? '#1e293b' : '#e2e8f0'}
                />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#0f172a' : '#ffffff',
                    borderColor: isDark ? '#334155' : '#e2e8f0',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="hours" name="Hours" fill="#6366f1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="mb-1 text-base font-semibold text-slate-900 dark:text-white">
            By Category
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Distribution of all completed hours
          </p>
          {!historyData?.categoryChart?.length ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">
              Complete a session to see breakdown
            </div>
          ) : (
            <div className="flex h-64 flex-col items-center justify-between">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={historyData.categoryChart}
                      dataKey="hours"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={3}
                    >
                      {historyData.categoryChart.map((entry, idx) => (
                        <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        borderColor: isDark ? '#334155' : '#e2e8f0',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs">
                {historyData.categoryChart.map((entry, idx) => (
                  <span key={entry.name} className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    {entry.name} ({entry.hours}h)
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* History */}
      <div className="space-y-3">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Work History</h2>
          <div className="flex flex-wrap gap-1.5">
            {['All', ...WORK_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  filterCat === cat
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading work history..." />
        ) : !historyData?.sessions?.length ? (
          <EmptyState
            icon={Clock}
            title="No completed work sessions"
            description="Start the timer above and stop it when you finish to build your productivity log."
          />
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">Description</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Started</th>
                    <th className="px-5 py-3.5">Duration</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {historyData.sessions.map((s) => (
                    <tr
                      key={s._id}
                      className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">
                        {s.description}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="badge bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                          {s.category}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                        {formatDateTime(s.startTime)}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {formatDuration(s.durationSeconds)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(s)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                          title="Delete session"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title="Log Manual Work Session"
        subtitle="Add a completed session you worked on offline."
      >
        <form onSubmit={handleManualSubmit} className="space-y-4">
          <div>
            <label className="label">Description</label>
            <input
              type="text"
              required
              placeholder="e.g., Reading system design book"
              className="input"
              value={manualForm.description}
              onChange={(e) => setManualForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="label">Category</label>
              <select
                className="input"
                value={manualForm.category}
                onChange={(e) => setManualForm((f) => ({ ...f, category: e.target.value }))}
              >
                {WORK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Duration (min)</label>
              <input
                type="number"
                required
                min={1}
                max={1440}
                className="input"
                value={manualForm.durationMinutes}
                onChange={(e) =>
                  setManualForm((f) => ({ ...f, durationMinutes: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="label">Date</label>
              <input
                type="date"
                required
                className="input"
                value={manualForm.sessionDate}
                onChange={(e) => setManualForm((f) => ({ ...f, sessionDate: e.target.value }))}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setManualOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={manualSaving} className="btn-primary">
              {manualSaving ? 'Saving...' : 'Save Session'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Work Session"
        message={`Remove "${deleteTarget?.description}" from your work history?`}
      />
    </div>
  );
};

export default WorkTrackerPage;
