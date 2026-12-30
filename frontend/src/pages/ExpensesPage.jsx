import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wallet,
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
import { useTheme } from '../context/ThemeContext';
import { formatDate, toDateInputValue } from '../utils/format';
import { downloadCsv } from '../utils/exportCsv';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

const CATEGORIES = [
  'Food',
  'Transport',
  'Bills',
  'Shopping',
  'Education',
  'Health',
  'Entertainment',
  'Salary',
  'Freelance',
  'Investment',
  'Other',
];

const PIE_COLORS = ['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];

const EMPTY_FORM = {
  title: '',
  amount: '',
  type: 'expense',
  category: 'Food',
  notes: '',
  date: toDateInputValue(),
};

const formatMoney = (n = 0) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(n) || 0);

const ExpensesPage = () => {
  const { isDark } = useTheme();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [catFilter, setCatFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [monthlyBudget, setMonthlyBudget] = useState(() => {
    const saved = Number(localStorage.getItem('pms_monthly_budget'));
    return saved > 0 ? saved : 1000;
  });

  const handleBudgetChange = (val) => {
    const num = Math.max(10, Number(val) || 1000);
    setMonthlyBudget(num);
    localStorage.setItem('pms_monthly_budget', String(num));
  };

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/expenses', {
        params: {
          type: typeFilter !== 'all' ? typeFilter : undefined,
          category: catFilter !== 'All' ? catFilter : undefined,
          search: search.trim() || undefined,
        },
      });
      setData(res.data);
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load expenses.'));
    } finally {
      setLoading(false);
    }
  }, [typeFilter, catFilter, search]);

  useEffect(() => {
    const id = setTimeout(fetchExpenses, 220);
    return () => clearTimeout(id);
  }, [fetchExpenses]);

  const openCreate = (defaultType = 'expense') => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      type: defaultType,
      category: defaultType === 'income' ? 'Salary' : 'Food',
      date: toDateInputValue(),
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item._id);
    setForm({
      title: item.title,
      amount: String(item.amount),
      type: item.type,
      category: item.category,
      notes: item.notes || '',
      date: toDateInputValue(item.date),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, amount: Number(form.amount) };
      if (editingId) {
        await api.put(`/expenses/${editingId}`, payload);
        toast.success('Record updated!');
      } else {
        await api.post('/expenses', payload);
        toast.success('Record added!');
      }
      setModalOpen(false);
      fetchExpenses();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to save record.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/expenses/${deleteTarget._id}`);
      toast.success('Record deleted.');
      setDeleteTarget(null);
      fetchExpenses();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to delete record.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = () => {
    const rows = data?.expenses || [];
    if (!rows.length) {
      toast.error('No records to export.');
      return;
    }
    downloadCsv(
      `pms-budget-${toDateInputValue()}.csv`,
      ['Title', 'Type', 'Amount', 'Category', 'Date', 'Notes'],
      rows.map((r) => [
        r.title,
        r.type,
        r.amount,
        r.category,
        r.date ? new Date(r.date).toISOString().slice(0, 10) : '',
        r.notes || '',
      ])
    );
    toast.success('Budget log exported to CSV.');
  };

  const stats = data?.stats || { totalIncome: 0, totalExpense: 0, balance: 0, count: 0 };
  const budgetPct = Math.min(100, Math.round((stats.totalExpense / Math.max(1, monthlyBudget)) * 100));
  const overBudget = stats.totalExpense > monthlyBudget;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Expense & Budget Tracker
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Track personal income, expenses, monthly cashflow, and spending categories.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExportCsv} className="btn-secondary">
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button type="button" onClick={() => openCreate('expense')} className="btn-primary">
            <Plus className="h-4 w-4" />
            Add Entry
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <ArrowDownLeft className="h-4 w-4 text-emerald-500" />
            Total Income
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatMoney(stats.totalIncome)}
          </p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <ArrowUpRight className="h-4 w-4 text-rose-500" />
            Total Expenses
          </div>
          <p className="mt-2 text-2xl font-bold text-rose-600 dark:text-rose-400">
            {formatMoney(stats.totalExpense)}
          </p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <Wallet className="h-4 w-4 text-indigo-500" />
            Net Balance
          </div>
          <p
            className={`mt-2 text-2xl font-bold ${
              stats.balance >= 0
                ? 'text-slate-900 dark:text-white'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatMoney(stats.balance)}
          </p>
        </div>
      </div>

      {/* Budget Limit Bar */}
      <div className="card p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Spending Limit —{' '}
              <span className={overBudget ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>
                {overBudget ? 'Over budget!' : `${budgetPct}% used`}
              </span>
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {formatMoney(stats.totalExpense)} spent out of {formatMoney(monthlyBudget)} budget
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            Budget ($):
            <input
              type="number"
              min={10}
              step={50}
              value={monthlyBudget}
              onChange={(e) => handleBudgetChange(e.target.value)}
              className="input w-28 py-1.5 text-xs"
            />
          </label>
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              overBudget
                ? 'bg-rose-500'
                : budgetPct > 75
                ? 'bg-amber-500'
                : 'bg-emerald-500'
            }`}
            style={{ width: `${budgetPct}%` }}
          />
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <h2 className="mb-1 text-base font-semibold text-slate-900 dark:text-white">
            6-Month Cashflow
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Income vs expenses by month
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data?.monthlyChart || []}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={isDark ? '#1e293b' : '#e2e8f0'}
                />
                <XAxis
                  dataKey="label"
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
                <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expense" name="Expense" fill="#f43f5e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="mb-1 text-base font-semibold text-slate-900 dark:text-white">
            Spending by Category
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">All-time expense split</p>
          {!data?.categoryChart?.length ? (
            <div className="flex h-60 items-center justify-center text-sm text-slate-400">
              Add an expense to see split
            </div>
          ) : (
            <div className="flex h-60 flex-col items-center justify-between">
              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.categoryChart}
                      dataKey="amount"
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
                    {entry.name}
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
            placeholder="Search entries..."
            className="input pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {['all', 'expense', 'income'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                typeFilter === t
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
          <select
            className="input w-40 py-1.5 text-xs"
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner label="Loading transactions..." />
      ) : !data?.expenses?.length ? (
        <EmptyState
          icon={Wallet}
          title="No transactions yet"
          description="Log your first expense or income entry to visualize cashflow."
          action={
            <button type="button" onClick={() => openCreate('expense')} className="btn-primary">
              <Plus className="h-4 w-4" />
              Add Entry
            </button>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Title</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5 text-right">Amount</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.expenses.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900 dark:text-white">{item.title}</p>
                      {item.notes && <p className="text-xs text-slate-400">{item.notes}</p>}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="badge bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {item.category}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                      {formatDate(item.date)}
                    </td>
                    <td
                      className={`px-5 py-3.5 text-right font-mono text-xs font-bold ${
                        item.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {item.type === 'income' ? '+' : '-'}
                      {formatMoney(item.amount)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Entry' : 'Add Budget Entry'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {['expense', 'income'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setForm((f) => ({ ...f, type: t }))}
                className={`rounded-xl py-2.5 text-sm font-semibold capitalize transition-colors ${
                  form.type === t
                    ? t === 'income'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-rose-600 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div>
            <label className="label">Title</label>
            <input
              type="text"
              required
              placeholder="e.g., Groceries, Monthly Salary, Internet Bill"
              className="input"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="label">Amount</label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                className="input"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              />
            </div>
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
              <label className="label">Date</label>
              <input
                type="date"
                required
                className="input"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="label">Notes (optional)</label>
            <textarea
              rows={2}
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
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Save Entry'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Entry"
        message={`Delete "${deleteTarget?.title}" permanently?`}
      />
    </div>
  );
};

export default ExpensesPage;
