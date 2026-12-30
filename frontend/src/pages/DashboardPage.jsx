import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Clock,
  Code2,
  Dumbbell,
  FileText,
  Flame,
  Image as ImageIcon,
  ListTodo,
  Plus,
  RefreshCw,
  Sparkles,
  StickyNote,
  Upload,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { formatDuration, formatRelativeTime } from '../utils/format';
import { DAILY_QUOTES, getDayQuoteIndex } from '../utils/quotes';
import { DashboardSkeleton } from '../components/Skeleton';
import ProgressRing from '../components/ProgressRing';

const ACTIVITY_META = {
  document: { icon: FileText, color: 'text-blue-600 bg-blue-50 dark:bg-blue-500/15 dark:text-blue-400' },
  picture: { icon: ImageIcon, color: 'text-violet-600 bg-violet-50 dark:bg-violet-500/15 dark:text-violet-400' },
  note: { icon: StickyNote, color: 'text-amber-600 bg-amber-50 dark:bg-amber-500/15 dark:text-amber-400' },
  work: { icon: Clock, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-500/15 dark:text-indigo-400' },
  gym: { icon: Dumbbell, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15 dark:text-emerald-400' },
  habit: { icon: Flame, color: 'text-orange-600 bg-orange-50 dark:bg-orange-500/15 dark:text-orange-400' },
  expense: { icon: Wallet, color: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-500/15 dark:text-cyan-400' },
  task: { icon: ListTodo, color: 'text-fuchsia-600 bg-fuchsia-50 dark:bg-fuchsia-500/15 dark:text-fuchsia-400' },
  problem: { icon: Code2, color: 'text-sky-600 bg-sky-50 dark:bg-sky-500/15 dark:text-sky-400' },
};

const DashboardPage = () => {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => new Date());
  const [quoteIdx, setQuoteIdx] = useState(getDayQuoteIndex);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await api.get('/dashboard/summary');
        if (active) setData(res.data);
      } catch (err) {
        if (active) setError(getApiError(err, 'Failed to load dashboard data.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = user?.name?.split(' ')[0] || 'there';

  const stats = data?.stats || {
    totalDocuments: 0,
    totalPictures: 0,
    totalNotes: 0,
    totalWorkouts: 0,
    totalWorkSeconds: 0,
    totalWorkHours: 0,
  };

  const statCards = [
    {
      label: 'Documents',
      value: stats.totalDocuments,
      sub: 'Uploaded files',
      icon: FileText,
      to: '/documents',
      iconBg: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
    },
    {
      label: 'Pictures',
      value: stats.totalPictures,
      sub: 'Stored photos',
      icon: ImageIcon,
      to: '/pictures',
      iconBg: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400',
    },
    {
      label: 'Notes',
      value: stats.totalNotes,
      sub: 'Created notes',
      icon: StickyNote,
      to: '/notes',
      iconBg: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    },
    {
      label: 'Working Hours',
      value: `${stats.totalWorkHours}h`,
      sub: formatDuration(stats.totalWorkSeconds),
      icon: Clock,
      to: '/work-tracker',
      iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
    },
    {
      label: 'Gym Activities',
      value: stats.totalWorkouts,
      sub: 'Logged workouts',
      icon: Dumbbell,
      to: '/gym-tracker',
      iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    },
  ];

  const quickActions = [
    { label: 'Upload Document', to: '/documents?action=new', icon: Upload },
    { label: 'Add Pictures', to: '/pictures?action=new', icon: ImageIcon },
    { label: 'New Note', to: '/notes?action=new', icon: Plus },
    { label: 'Start Work Timer', to: '/work-tracker', icon: Clock },
    { label: 'Log Workout', to: '/gym-tracker?action=new', icon: Dumbbell },
  ];

  if (loading) {
    return <DashboardSkeleton />;
  }

  const dailyQuote = DAILY_QUOTES[quoteIdx % DAILY_QUOTES.length];
  const weeklyWorkHours = (data?.weeklyChart || []).reduce((sum, d) => sum + (d.workHours || 0), 0);
  const weeklyWorkGoal = 20;

  return (
    <div className="space-y-6">
      <div className="card relative overflow-hidden border-0 bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-medium text-indigo-100">
              {now.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              {greeting}, {firstName}
            </h1>
            <p className="mt-1.5 text-sm text-indigo-100/90">
              Here&apos;s your live personal maintenance snapshot across all modules.
            </p>
          </div>
          <div className="rounded-2xl bg-white/15 px-4 py-2.5 text-right backdrop-blur-sm">
            <p className="font-mono text-2xl font-bold tabular-nums tracking-tight">
              {now.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </p>
            <p className="text-[11px] font-medium uppercase tracking-wider text-indigo-100">
              Local Time
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2.5">
        {quickActions.map(({ label, to, icon: Icon }) => (
          <Link
            key={label}
            to={to}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500/50 dark:hover:text-indigo-400"
          >
            <Icon className="h-3.5 w-3.5 text-indigo-500" />
            {label}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {statCards.map(({ label, value, sub, icon: Icon, to, iconBg }) => (
          <Link
            key={label}
            to={to}
            className="card group p-5 hover:-translate-y-0.5 hover:shadow-card-hover"
          >
            <div className="flex items-start justify-between">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconBg}`}>
                <Icon className="h-5 w-5" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-indigo-500 dark:text-slate-600" />
            </div>
            <p className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {value}
            </p>
            <p className="mt-0.5 text-sm font-medium text-slate-600 dark:text-slate-300">{label}</p>
            <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">{sub}</p>
          </Link>
        ))}
      </div>

      {/* Extra Module Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link to="/work-tracker" className="card p-5 hover:shadow-card-hover">
          <ProgressRing
            value={weeklyWorkHours}
            max={weeklyWorkGoal}
            size={68}
            strokeWidth={6}
            color="var(--accent-main, #6366f1)"
            label="Weekly Focus Goal"
            sublabel={`${weeklyWorkHours.toFixed(1)}h of ${weeklyWorkGoal}h target`}
          />
        </Link>

        <Link to="/habits" className="card p-5 hover:shadow-card-hover">
          <ProgressRing
            value={stats.habitsDoneToday ?? 0}
            max={Math.max(1, stats.totalHabits ?? 1)}
            size={68}
            strokeWidth={6}
            color="#10b981"
            label="Habits Today"
            sublabel={`${stats.habitsDoneToday ?? 0} of ${stats.totalHabits ?? 0} checked in`}
          />
        </Link>

        <div className="card flex flex-col justify-between gap-2 p-5">
          <div className="flex items-start justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <Sparkles className="h-3.5 w-3.5" />
              Daily Motivation
            </span>
            <button
              type="button"
              onClick={() => setQuoteIdx((i) => (i + 1) % DAILY_QUOTES.length)}
              className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              title="Next quote"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="text-xs italic leading-relaxed text-slate-700 dark:text-slate-200">
            &ldquo;{dailyQuote.text}&rdquo;
          </p>
          <p className="text-[11px] font-medium text-slate-400">— {dailyQuote.author}</p>
        </div>
      </div>

      {/* Live Quick Counts */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link to="/coding" className="card flex items-center justify-between p-4 hover:shadow-card-hover">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
              <Code2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">LeetCode / CF</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {stats.totalProblems ?? 0} solved
              </p>
            </div>
          </div>
          <ArrowUpRight className="h-4 w-4 text-slate-300" />
        </Link>

        <Link to="/tasks" className="card flex items-center justify-between p-4 hover:shadow-card-hover">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-500/15 dark:text-fuchsia-400">
              <ListTodo className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pending Tasks</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {stats.pendingTasksCount ?? 0}
              </p>
            </div>
          </div>
          <ArrowUpRight className="h-4 w-4 text-slate-300" />
        </Link>

        <Link to="/expenses" className="card flex items-center justify-between p-4 hover:shadow-card-hover">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Net Balance</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(
                  stats.netBalance ?? 0
                )}
              </p>
            </div>
          </div>
          <ArrowUpRight className="h-4 w-4 text-slate-300" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Weekly Productivity
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Work hours & workout hours over the last 7 days
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
                Work (hrs)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Gym (hrs)
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={(data?.weeklyChart || []).map((d) => ({
                  ...d,
                  gymHours: Number(((d.workoutMinutes || 0) / 60).toFixed(2)),
                }))}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="workGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gymGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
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
                    color: isDark ? '#f1f5f9' : '#0f172a',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="workHours"
                  name="Work Hours"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  fill="url(#workGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="gymHours"
                  name="Workout Hours"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#gymGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card flex flex-col p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent Activity
            </h2>
            <Link
              to="/history"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              View all
            </Link>
          </div>

          {!data?.recentActivities?.length ? (
            <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                No activity yet
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Start by uploading a file, creating a note, or tracking work.
              </p>
            </div>
          ) : (
            <ul className="space-y-3.5 overflow-y-auto">
              {data.recentActivities.slice(0, 7).map((act) => {
                const meta = ACTIVITY_META[act.type] || ACTIVITY_META.note;
                const Icon = meta.icon;
                return (
                  <li key={act._id} className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${meta.color}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                        {act.title}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {act.description || act.action}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] text-slate-400">
                      {formatRelativeTime(act.occurredAt)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
