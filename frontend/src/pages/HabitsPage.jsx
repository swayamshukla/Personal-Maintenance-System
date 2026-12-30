import React, { useCallback, useEffect, useState } from 'react';
import { Check, Flame, Pencil, Plus, Target, Trash2, Trophy } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getApiError } from '../api/client';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import PageHeader from '../components/PageHeader';

const HABIT_CATEGORIES = ['All', 'Health', 'Fitness', 'Learning', 'Productivity', 'Mindfulness', 'Personal'];
const FORM_CATEGORIES = HABIT_CATEGORIES.slice(1);
const COLOR_OPTIONS = ['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'Health',
  color: '#6366f1',
  targetPerWeek: 7,
};

const HabitsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchHabits = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/habits', {
        params: { category: category !== 'All' ? category : undefined },
      });
      setData(res.data);
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load habits.'));
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    fetchHabits();
  }, [fetchHabits]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (habit) => {
    setEditingId(habit._id);
    setForm({
      title: habit.title,
      description: habit.description || '',
      category: habit.category,
      color: habit.color || '#6366f1',
      targetPerWeek: habit.targetPerWeek || 7,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, targetPerWeek: Number(form.targetPerWeek) };
      if (editingId) {
        await api.put(`/habits/${editingId}`, payload);
        toast.success('Habit updated!');
      } else {
        await api.post('/habits', payload);
        toast.success('Habit created!');
      }
      setModalOpen(false);
      fetchHabits();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to save habit.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleDay = async (habit, dateKey) => {
    try {
      await api.post(`/habits/${habit._id}/toggle`, { date: dateKey });
      fetchHabits();
    } catch (err) {
      toast.error(getApiError(err, 'Could not update check-in.'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/habits/${deleteTarget._id}`);
      toast.success('Habit deleted.');
      setDeleteTarget(null);
      fetchHabits();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to delete habit.'));
    } finally {
      setDeleting(false);
    }
  };

  const stats = data?.stats || {
    totalHabits: 0,
    completedTodayCount: 0,
    bestOverallStreak: 0,
    avgWeeklyRate: 0,
  };
  const days = data?.days || [];
  const habits = data?.habits || [];

  const last28Keys = Array.from({ length: 28 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (27 - idx));
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Flame}
        title="Daily Habits"
        subtitle="Build consistency with daily check-ins, weekly targets, and streak tracking."
        actions={
          <button type="button" onClick={openCreate} className="btn-primary">
            <Plus className="h-4 w-4" />
            New Habit
          </button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <Target className="h-4 w-4 text-indigo-500" />
            Active Habits
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {stats.totalHabits}
          </p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <Check className="h-4 w-4 text-emerald-500" />
            Done Today
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {stats.completedTodayCount} / {stats.totalHabits}
          </p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <Flame className="h-4 w-4 text-amber-500" />
            Best Streak
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {stats.bestOverallStreak} days
          </p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <Trophy className="h-4 w-4 text-blue-500" />
            Weekly Completion
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {stats.avgWeeklyRate}%
          </p>
        </div>
      </div>

      {/* Category Filter */}
      <div className="card flex flex-wrap gap-1.5 p-4">
        {HABIT_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              category === cat
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading habits..." />
      ) : !habits.length ? (
        <EmptyState
          icon={Flame}
          title="No habits yet"
          description="Create a daily habit to start building streaks and tracking your weekly consistency."
          action={
            <button type="button" onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" />
              Create Habit
            </button>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="min-w-[210px] px-5 py-3.5">Habit</th>
                  {days.map((d) => (
                    <th key={d.key} className="px-2 py-3.5 text-center">
                      <div>{d.label}</div>
                      <div className="text-[10px] font-normal text-slate-400">
                        {d.fullLabel.split(' ')[1]}
                      </div>
                    </th>
                  ))}
                  <th className="px-4 py-3.5 text-center">Streak</th>
                  <th className="px-4 py-3.5 text-center">Week</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {habits.map((h) => {
                  const completedSet = new Set(h.completedDates || []);
                  return (
                    <tr key={h._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="px-5 py-4">
                        <div className="flex items-start gap-2.5">
                          <span
                            className="mt-1.5 h-3 w-3 shrink-0 rounded-full"
                            style={{ backgroundColor: h.color }}
                          />
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">{h.title}</p>
                            <p className="text-xs text-slate-400">
                              {h.category} · Target {h.targetPerWeek}×/week
                            </p>
                          </div>
                        </div>
                      </td>

                      {days.map((d) => {
                        const checked = completedSet.has(d.key);
                        return (
                          <td key={d.key} className="px-2 py-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleDay(h, d.key)}
                              title={`${h.title} — ${d.fullLabel}`}
                              className={`mx-auto flex h-8 w-8 items-center justify-center rounded-lg border transition-all ${
                                checked
                                  ? 'border-transparent text-white shadow-sm'
                                  : 'border-slate-200 bg-white text-transparent hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800'
                              }`}
                              style={checked ? { backgroundColor: h.color } : undefined}
                            >
                              <Check className="h-4 w-4" />
                            </button>
                          </td>
                        );
                      })}

                      <td className="px-4 py-4 text-center">
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                          <Flame className="h-3 w-3" />
                          {h.currentStreak}d
                        </span>
                      </td>

                      <td className="px-4 py-4 text-center">
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {h.completedThisWeek}/{h.targetPerWeek}
                        </div>
                        <div className="mx-auto mt-1 h-1.5 w-14 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${h.weeklyProgressPct}%`,
                              backgroundColor: h.color,
                            }}
                          />
                        </div>
                      </td>

                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(h)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(h)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 28-Day Consistency Heatmap */}
      {habits.length > 0 && (
        <section className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                28-Day Consistency Heatmap
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Visual completion history over the last 4 weeks
              </p>
            </div>
            <span className="text-[11px] font-medium text-slate-400">4 weeks ago → Today</span>
          </div>
          <div className="space-y-3">
            {habits.map((h) => {
              const set = new Set(h.completedDates || []);
              return (
                <div key={`heat-${h._id}`} className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
                  <span className="w-40 shrink-0 truncate text-xs font-medium text-slate-700 dark:text-slate-300">
                    {h.title}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {last28Keys.map((key) => {
                      const done = set.has(key);
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => handleToggleDay(h, key)}
                          title={`${h.title} · ${key}${done ? ' (done)' : ''}`}
                          className={`h-4 w-4 rounded-sm transition-transform hover:scale-125 ${
                            done ? '' : 'bg-slate-100 dark:bg-slate-800'
                          }`}
                          style={done ? { backgroundColor: h.color } : undefined}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Habit' : 'New Habit'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label">Habit Title</label>
            <input
              type="text"
              required
              placeholder="e.g., Drink 3L water, Read 30 minutes, Meditate"
              className="input"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Category</label>
              <select
                className="input"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                {FORM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Target Days / Week</label>
              <input
                type="number"
                required
                min={1}
                max={7}
                className="input"
                value={form.targetPerWeek}
                onChange={(e) => setForm((f) => ({ ...f, targetPerWeek: e.target.value }))}
              />
            </div>
          </div>
          <div>
            <label className="label">Accent Color</label>
            <div className="flex gap-2">
              {COLOR_OPTIONS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, color: hex }))}
                  className={`h-8 w-8 rounded-full border-2 transition-transform ${
                    form.color === hex
                      ? 'scale-110 border-slate-900 dark:border-white'
                      : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
          <div>
            <label className="label">Description (optional)</label>
            <textarea
              rows={2}
              className="input resize-none"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Habit'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Habit"
        message={`Delete "${deleteTarget?.title}" and its streak history?`}
      />
    </div>
  );
};

export default HabitsPage;
