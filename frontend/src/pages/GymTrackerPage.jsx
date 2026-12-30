import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Download,
  Dumbbell,
  Flame,
  Pencil,
  Plus,
  Search,
  Timer,
  Trash2,
  Trophy,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import toast from 'react-hot-toast';
import api, { getApiError } from '../api/client';
import { useTheme } from '../context/ThemeContext';
import { formatDate, toDateInputValue } from '../utils/format';
import { downloadCsv } from '../utils/exportCsv';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

const WORKOUT_CATEGORIES = [
  'Strength',
  'Cardio',
  'Chest',
  'Back',
  'Legs',
  'Shoulders',
  'Arms',
  'Core',
  'Flexibility',
  'Other',
];

const PIE_COLORS = ['#10b981', '#6366f1', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];

const EMPTY_FORM = {
  exerciseName: '',
  category: 'Strength',
  sets: 3,
  reps: 10,
  weightKg: 0,
  durationMinutes: 30,
  caloriesBurned: '',
  notes: '',
  workoutDate: toDateInputValue(),
};

const GymTrackerPage = () => {
  const { isDark } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchWorkouts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/workouts', {
        params: {
          search: search.trim() || undefined,
          category: category !== 'All' ? category : undefined,
        },
      });
      setData(res.data);
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load workouts.'));
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    const id = setTimeout(fetchWorkouts, 220);
    return () => clearTimeout(id);
  }, [fetchWorkouts]);

  const openCreate = useCallback(() => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, workoutDate: toDateInputValue() });
    setModalOpen(true);
  }, []);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      openCreate();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, openCreate]);

  const openEdit = (w) => {
    setEditingId(w._id);
    setForm({
      exerciseName: w.exerciseName,
      category: w.category,
      sets: w.sets,
      reps: w.reps,
      weightKg: w.weightKg ?? 0,
      durationMinutes: w.durationMinutes,
      caloriesBurned: w.caloriesBurned ?? '',
      notes: w.notes || '',
      workoutDate: toDateInputValue(w.workoutDate),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        sets: Number(form.sets),
        reps: Number(form.reps),
        weightKg: Number(form.weightKg || 0),
        durationMinutes: Number(form.durationMinutes),
        caloriesBurned: form.caloriesBurned === '' ? null : Number(form.caloriesBurned),
      };
      if (editingId) {
        await api.put(`/workouts/${editingId}`, payload);
        toast.success('Workout updated!');
      } else {
        await api.post('/workouts', payload);
        toast.success('Workout logged!');
      }
      setModalOpen(false);
      fetchWorkouts();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to save workout.'));
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const workouts = data?.workouts || [];
    if (!workouts.length) {
      toast.error('No workouts to export.');
      return;
    }
    downloadCsv(
      `pms-workouts-${toDateInputValue()}.csv`,
      ['Exercise', 'Category', 'Sets', 'Reps', 'Weight (kg)', 'Duration (min)', 'Calories', 'PR', 'Date', 'Notes'],
      workouts.map((w) => [
        w.exerciseName,
        w.category,
        w.sets,
        w.reps,
        w.weightKg || 0,
        w.durationMinutes,
        w.caloriesBurned ?? '',
        w.isPR ? 'Yes' : 'No',
        w.workoutDate ? new Date(w.workoutDate).toISOString().slice(0, 10) : '',
        w.notes || '',
      ])
    );
    toast.success('Workouts exported to CSV.');
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/workouts/${deleteTarget._id}`);
      toast.success('Workout deleted.');
      setDeleteTarget(null);
      fetchWorkouts();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to delete workout.'));
    } finally {
      setDeleting(false);
    }
  };

  const stats = data?.stats || {
    totalWorkouts: 0,
    weeklySessions: 0,
    totalMinutes: 0,
    totalCalories: 0,
    totalVolume: 0,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Gym Activity Tracker
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Log exercises, track sets, reps, weights, calories, and visualize weekly progress.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExportCsv} className="btn-secondary">
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button type="button" onClick={openCreate} className="btn-primary">
            <Plus className="h-4 w-4" />
            Log Workout
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <Dumbbell className="h-4 w-4 text-emerald-500" />
            Total Workouts
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {stats.totalWorkouts}
          </p>
          <p className="text-xs text-slate-400">{stats.weeklySessions} in the last 7 days</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <Timer className="h-4 w-4 text-indigo-500" />
            Active Time
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {stats.totalMinutes} min
          </p>
          <p className="text-xs text-slate-400">{(stats.totalMinutes / 60).toFixed(1)} hours total</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <Flame className="h-4 w-4 text-amber-500" />
            Calories Burned
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {stats.totalCalories.toLocaleString()}
          </p>
          <p className="text-xs text-slate-400">kcal logged</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <Trophy className="h-4 w-4 text-blue-500" />
            Total Volume
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {stats.totalVolume.toLocaleString()} kg
          </p>
          <p className="text-xs text-slate-400">Sets × reps × weight</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-6">
          <h2 className="mb-1 text-base font-semibold text-slate-900 dark:text-white">
            Weekly Workout Duration
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">Minutes trained per day</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data?.weeklyChart || []}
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
                <Bar dataKey="minutes" name="Minutes" fill="#10b981" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="mb-1 text-base font-semibold text-slate-900 dark:text-white">
            Weekly Volume Progress
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Total kg lifted (sets × reps × weight)
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data?.weeklyChart || []}
                margin={{ top: 8, right: 12, left: -10, bottom: 0 }}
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
                <Line
                  type="monotone"
                  dataKey="volume"
                  name="Volume (kg)"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#6366f1' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="mb-1 text-base font-semibold text-slate-900 dark:text-white">
            Muscle Group Split
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Workouts by category
          </p>
          {!data?.categoryChart?.length ? (
            <div className="flex h-60 items-center justify-center text-sm text-slate-400">
              Log workouts to see split
            </div>
          ) : (
            <div className="flex h-60 flex-col items-center justify-between">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.categoryChart}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={66}
                      paddingAngle={3}
                    >
                      {data.categoryChart.map((entry, idx) => (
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
                {data.categoryChart.slice(0, 5).map((entry, idx) => (
                  <span key={entry.name} className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    {entry.name} ({entry.count})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="card flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 md:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search exercise name or notes..."
            className="input pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input md:w-48"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="All">All Categories</option>
          {WORKOUT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Workouts Table */}
      {loading ? (
        <LoadingSpinner label="Loading workout records..." />
      ) : !data?.workouts?.length ? (
        <EmptyState
          icon={Dumbbell}
          title="No workouts logged"
          description="Log your first workout to start tracking progress charts and personal volume."
          action={
            <button type="button" onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" />
              Log Workout
            </button>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Exercise</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Sets × Reps</th>
                  <th className="px-5 py-3.5">Weight</th>
                  <th className="px-5 py-3.5">Duration</th>
                  <th className="px-5 py-3.5">Calories</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.workouts.map((w) => (
                  <tr
                    key={w._id}
                    className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {w.exerciseName}
                        </p>
                        {w.isPR && (
                          <span
                            className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                            title="Personal Record weight for this exercise"
                          >
                            <Trophy className="h-2.5 w-2.5" />
                            PR
                          </span>
                        )}
                      </div>
                      {w.notes && (
                        <p className="max-w-xs truncate text-xs text-slate-400">{w.notes}</p>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="badge bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                        {w.category}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {w.sets} × {w.reps}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {w.weightKg ? `${w.weightKg} kg` : 'Bodyweight'}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {w.durationMinutes} min
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {w.caloriesBurned != null ? `${w.caloriesBurned} kcal` : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                      {formatDate(w.workoutDate)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(w)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                          title="Edit workout"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(w)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                          title="Delete workout"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Workout' : 'Log Workout'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Exercise Name</label>
              <input
                type="text"
                required
                placeholder="e.g., Bench Press, Squats, Running"
                className="input"
                value={form.exerciseName}
                onChange={(e) => setForm((f) => ({ ...f, exerciseName: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Category</label>
              <select
                className="input"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                {WORKOUT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="label">Sets</label>
              <input
                type="number"
                required
                min={1}
                max={100}
                className="input"
                value={form.sets}
                onChange={(e) => setForm((f) => ({ ...f, sets: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Reps</label>
              <input
                type="number"
                required
                min={1}
                max={1000}
                className="input"
                value={form.reps}
                onChange={(e) => setForm((f) => ({ ...f, reps: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Weight (kg)</label>
              <input
                type="number"
                min={0}
                step="0.5"
                className="input"
                value={form.weightKg}
                onChange={(e) => setForm((f) => ({ ...f, weightKg: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Duration (min)</label>
              <input
                type="number"
                required
                min={1}
                max={600}
                className="input"
                value={form.durationMinutes}
                onChange={(e) => setForm((f) => ({ ...f, durationMinutes: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Calories Burned (optional)</label>
              <input
                type="number"
                min={0}
                placeholder="e.g., 280"
                className="input"
                value={form.caloriesBurned}
                onChange={(e) => setForm((f) => ({ ...f, caloriesBurned: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Workout Date</label>
              <input
                type="date"
                required
                className="input"
                value={form.workoutDate}
                onChange={(e) => setForm((f) => ({ ...f, workoutDate: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="label">Notes (optional)</label>
            <textarea
              rows={2}
              placeholder="Form cues, how it felt, PR achieved..."
              className="input resize-none"
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Log Workout'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Workout"
        message={`Delete "${deleteTarget?.exerciseName}" from your workout log?`}
      />
    </div>
  );
};

export default GymTrackerPage;
