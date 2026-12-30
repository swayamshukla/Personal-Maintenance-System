import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Circle,
  ListTodo,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getApiError } from '../api/client';
import { formatDate, toDateInputValue } from '../utils/format';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import PageHeader from '../components/PageHeader';

const CATEGORIES = ['Personal', 'Work', 'Study', 'Health', 'Finance', 'Errands', 'Other'];
const PRIORITIES = ['low', 'medium', 'high'];
const STATUSES = ['todo', 'in_progress', 'done'];

const PRIORITY_BADGE = {
  low: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  medium: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  high: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
};

const STATUS_LABEL = {
  todo: 'To Do',
  in_progress: 'In Progress',
  done: 'Done',
};

const EMPTY_FORM = {
  title: '',
  description: '',
  priority: 'medium',
  status: 'todo',
  category: 'Personal',
  dueDate: '',
};

const TasksPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [quickTitle, setQuickTitle] = useState('');
  const [quickAdding, setQuickAdding] = useState(false);

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    setQuickAdding(true);
    try {
      await api.post('/tasks', { title: quickTitle.trim(), priority: 'medium', category: 'Personal' });
      setQuickTitle('');
      toast.success('Task added!');
      fetchTasks();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to add task.'));
    } finally {
      setQuickAdding(false);
    }
  };

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/tasks', {
        params: {
          status: statusFilter !== 'all' ? statusFilter : undefined,
          priority: priorityFilter !== 'all' ? priorityFilter : undefined,
          search: search.trim() || undefined,
        },
      });
      setData(res.data);
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load tasks.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, search]);

  useEffect(() => {
    const id = setTimeout(fetchTasks, 200);
    return () => clearTimeout(id);
  }, [fetchTasks]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (task) => {
    setEditingId(task._id);
    setForm({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      status: task.status,
      category: task.category,
      dueDate: task.dueDate ? toDateInputValue(task.dueDate) : '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        dueDate: form.dueDate || null,
      };
      if (editingId) {
        await api.put(`/tasks/${editingId}`, payload);
        toast.success('Task updated!');
      } else {
        await api.post('/tasks', payload);
        toast.success('Task created!');
      }
      setModalOpen(false);
      fetchTasks();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to save task.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (task) => {
    try {
      const res = await api.patch(`/tasks/${task._id}/toggle`);
      toast.success(res.data.message);
      fetchTasks();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to update task.'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/tasks/${deleteTarget._id}`);
      toast.success('Task deleted.');
      setDeleteTarget(null);
      fetchTasks();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to delete task.'));
    } finally {
      setDeleting(false);
    }
  };

  const stats = data?.stats || { total: 0, todo: 0, inProgress: 0, done: 0, overdue: 0 };
  const tasks = data?.tasks || [];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ListTodo}
        title="Tasks & To-Do"
        subtitle="Plan daily priorities with deadlines, statuses, and overdue reminders."
        actions={
          <button type="button" onClick={openCreate} className="btn-primary">
            <Plus className="h-4 w-4" />
            New Task
          </button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            To Do
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{stats.todo}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            In Progress
          </p>
          <p className="mt-2 text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {stats.inProgress}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Completed
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {stats.done}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Overdue
          </p>
          <p className="mt-2 text-2xl font-bold text-rose-600 dark:text-rose-400">
            {stats.overdue}
          </p>
        </div>
      </div>

      {/* Quick Add */}
      <form onSubmit={handleQuickAdd} className="card flex gap-2 p-3">
        <input
          type="text"
          placeholder="Quick-add a task and press Enter..."
          className="input flex-1 border-transparent bg-slate-50 dark:bg-slate-800/60"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
        />
        <button type="submit" disabled={quickAdding || !quickTitle.trim()} className="btn-primary shrink-0">
          <Plus className="h-4 w-4" />
          Add
        </button>
      </form>

      {/* Filters */}
      <div className="card flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 md:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search tasks..."
            className="input pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {['all', ...STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {st === 'all' ? 'All' : STATUS_LABEL[st]}
            </button>
          ))}
          <select
            className="input w-36 py-1.5 text-xs"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="all">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p.charAt(0).toUpperCase() + p.slice(1)} Priority
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading tasks..." />
      ) : !tasks.length ? (
        <EmptyState
          icon={ListTodo}
          title="No tasks found"
          description="Add a task with a priority and deadline to stay organized."
          action={
            <button type="button" onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" />
              New Task
            </button>
          }
        />
      ) : (
        <div className="card divide-y divide-slate-100 dark:divide-slate-800">
          {tasks.map((task) => {
            const done = task.status === 'done';
            return (
              <div
                key={task._id}
                className="flex flex-col gap-3 p-4 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/30 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => handleToggle(task)}
                    className={`mt-0.5 shrink-0 transition-colors ${
                      done
                        ? 'text-emerald-500 hover:text-emerald-600'
                        : 'text-slate-300 hover:text-indigo-500 dark:text-slate-600'
                    }`}
                    title={done ? 'Reopen task' : 'Mark complete'}
                  >
                    {done ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={`text-sm font-semibold ${
                          done
                            ? 'text-slate-400 line-through dark:text-slate-500'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {task.title}
                      </p>
                      <span className={`badge capitalize ${PRIORITY_BADGE[task.priority]}`}>
                        {task.priority}
                      </span>
                      <span className="badge bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                        {task.category}
                      </span>
                      {task.status === 'in_progress' && (
                        <span className="badge bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                          In Progress
                        </span>
                      )}
                      {task.isOverdue && (
                        <span className="badge inline-flex items-center gap-1 bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                          <AlertCircle className="h-3 w-3" />
                          Overdue
                        </span>
                      )}
                    </div>
                    {task.description && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {task.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 pl-8 sm:shrink-0 sm:pl-0">
                  {task.dueDate && (
                    <span
                      className={`inline-flex items-center gap-1 text-xs ${
                        task.isOverdue
                          ? 'font-semibold text-rose-600 dark:text-rose-400'
                          : 'text-slate-400'
                      }`}
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(task.dueDate)}
                    </span>
                  )}
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(task)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(task)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Task' : 'New Task'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label">Task Title</label>
            <input
              type="text"
              required
              placeholder="e.g., Submit assignment, Renew domain..."
              className="input"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Priority</label>
              <select
                className="input"
                value={form.priority}
                onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select
                className="input"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Category</label>
              <select
                className="input"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Due Date (optional)</label>
              <input
                type="date"
                className="input"
                value={form.dueDate}
                onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="label">Description (optional)</label>
            <textarea
              rows={3}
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
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Task"
        message={`Delete "${deleteTarget?.title}" permanently?`}
      />
    </div>
  );
};

export default TasksPage;
