import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  Code2,
  Download,
  Dumbbell,
  FileText,
  Flame,
  History,
  Image as ImageIcon,
  ListTodo,
  RotateCcw,
  Search,
  StickyNote,
  Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getApiError } from '../api/client';
import { formatDateTime, toDateInputValue } from '../utils/format';
import { downloadCsv } from '../utils/exportCsv';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const TYPE_OPTIONS = [
  { key: 'all', label: 'All Activity' },
  { key: 'document', label: 'Documents' },
  { key: 'picture', label: 'Pictures' },
  { key: 'note', label: 'Notes' },
  { key: 'work', label: 'Work Sessions' },
  { key: 'gym', label: 'Gym Workouts' },
  { key: 'habit', label: 'Habits' },
  { key: 'expense', label: 'Expenses' },
  { key: 'task', label: 'Tasks' },
  { key: 'problem', label: 'LeetCode / CF' },
];

const TYPE_STYLE = {
  document: {
    label: 'Document',
    icon: FileText,
    badge: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
    dot: 'bg-blue-500',
  },
  picture: {
    label: 'Picture',
    icon: ImageIcon,
    badge: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
    dot: 'bg-violet-500',
  },
  note: {
    label: 'Note',
    icon: StickyNote,
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  work: {
    label: 'Work',
    icon: Clock,
    badge: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
    dot: 'bg-indigo-500',
  },
  gym: {
    label: 'Gym',
    icon: Dumbbell,
    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
  habit: {
    label: 'Habit',
    icon: Flame,
    badge: 'bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300',
    dot: 'bg-orange-500',
  },
  expense: {
    label: 'Budget',
    icon: Wallet,
    badge: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300',
    dot: 'bg-cyan-500',
  },
  task: {
    label: 'Task',
    icon: ListTodo,
    badge: 'bg-fuchsia-50 text-fuchsia-700 dark:bg-fuchsia-500/15 dark:text-fuchsia-300',
    dot: 'bg-fuchsia-500',
  },
  problem: {
    label: 'Coding',
    icon: Code2,
    badge: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
    dot: 'bg-sky-500',
  },
};

const ActivityHistoryPage = () => {
  const [activities, setActivities] = useState([]);
  const [typeCounts, setTypeCounts] = useState({});
  const [loading, setLoading] = useState(true);

  const [type, setType] = useState('all');
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchActivities = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/activities', {
        params: {
          type: type !== 'all' ? type : undefined,
          search: search.trim() || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        },
      });
      setActivities(res.data.activities || []);
      setTypeCounts(res.data.typeCounts || {});
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load activity history.'));
    } finally {
      setLoading(false);
    }
  }, [type, search, startDate, endDate]);

  useEffect(() => {
    const id = setTimeout(fetchActivities, 220);
    return () => clearTimeout(id);
  }, [fetchActivities]);

  const resetFilters = () => {
    setType('all');
    setSearch('');
    setStartDate('');
    setEndDate('');
  };

  const handleExportCsv = () => {
    if (!activities.length) {
      toast.error('No activity entries to export.');
      return;
    }
    downloadCsv(
      `pms-activity-history-${toDateInputValue()}.csv`,
      ['Title', 'Type', 'Action', 'Description', 'Occurred At'],
      activities.map((a) => [
        a.title,
        a.type,
        a.action,
        a.description || '',
        a.occurredAt ? new Date(a.occurredAt).toISOString() : '',
      ])
    );
    toast.success('Activity history exported to CSV.');
  };

  const hasFilters = type !== 'all' || search.trim() || startDate || endDate;
  const totalAll = Object.values(typeCounts).reduce((sum, n) => sum + (n || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Activity History
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Centralized chronological log of your documents, photos, notes, work sessions, and
            workouts.
          </p>
        </div>
        <button type="button" onClick={handleExportCsv} className="btn-secondary">
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="card space-y-4 p-4">
        <div className="flex flex-wrap gap-1.5">
          {TYPE_OPTIONS.map((opt) => {
            const count = opt.key === 'all' ? totalAll : typeCounts[opt.key] || 0;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setType(opt.key)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  type === opt.key
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {opt.label}
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                    type === opt.key
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 dark:border-slate-800 md:grid-cols-12 md:items-end">
          <div className="relative md:col-span-5">
            <label className="label">Search</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search title or description..."
                className="input pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label className="label">From Date</label>
            <input
              type="date"
              className="input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="md:col-span-3">
            <label className="label">To Date</label>
            <input
              type="date"
              className="input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <div className="md:col-span-1">
            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasFilters}
              className="btn-secondary w-full"
              title="Reset filters"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Timeline */}
      {loading ? (
        <LoadingSpinner label="Loading activity timeline..." />
      ) : !activities.length ? (
        <EmptyState
          icon={History}
          title="No matching activity"
          description={
            hasFilters
              ? 'Try widening the date range or clearing your filters.'
              : 'Actions you take across PMS will automatically appear here.'
          }
          action={
            hasFilters && (
              <button type="button" onClick={resetFilters} className="btn-secondary">
                <RotateCcw className="h-4 w-4" />
                Clear Filters
              </button>
            )
          }
        />
      ) : (
        <div className="card divide-y divide-slate-100 dark:divide-slate-800">
          {activities.map((act) => {
            const meta = TYPE_STYLE[act.type] || TYPE_STYLE.note;
            const Icon = meta.icon;
            return (
              <div
                key={act._id}
                className="flex flex-col gap-3 p-4 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/30 sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.badge}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {act.title}
                      </p>
                      <span className={`badge ${meta.badge}`}>{meta.label}</span>
                      <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                        {act.action}
                      </span>
                    </div>
                    {act.description && (
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {act.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pl-13 text-xs text-slate-400 sm:shrink-0 sm:pl-0">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatDateTime(act.occurredAt)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ActivityHistoryPage;
