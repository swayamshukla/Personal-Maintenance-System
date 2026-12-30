import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getApiError } from '../api/client';
import { formatDate, toDateInputValue } from '../utils/format';
import { downloadCsv } from '../utils/exportCsv';
import PageHeader from '../components/PageHeader';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

const PLATFORMS = ['All', 'LeetCode', 'Codeforces', 'Other'];
const FORM_PLATFORMS = PLATFORMS.slice(1);
const DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Unrated'];
const STATUSES = ['Solved', 'Attempted', 'Revisit'];
const LANGUAGES = ['C++', 'Java', 'Python', 'JavaScript', 'TypeScript', 'C', 'Go', 'Rust', 'Other'];

const PLATFORM_STYLE = {
  LeetCode: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  Codeforces: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
  Other: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

const DIFF_STYLE = {
  Easy: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  Medium: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  Hard: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  Unrated: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

const STATUS_STYLE = {
  Solved: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  Attempted: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  Revisit: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
};

const EMPTY_FORM = {
  platform: 'LeetCode',
  problemId: '',
  title: '',
  problemUrl: '',
  difficulty: 'Medium',
  rating: '',
  status: 'Solved',
  language: 'C++',
  topics: '',
  timeComplexity: '',
  spaceComplexity: '',
  code: '',
  notes: '',
  solvedAt: toDateInputValue(),
};

const CodingPracticePage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [platform, setPlatform] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [status, setStatus] = useState('All');
  const [language, setLanguage] = useState('All');
  const [activeTopic, setActiveTopic] = useState('');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [viewingProblem, setViewingProblem] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchProblems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/problems', {
        params: {
          platform: platform !== 'All' ? platform : undefined,
          difficulty: difficulty !== 'All' ? difficulty : undefined,
          status: status !== 'All' ? status : undefined,
          language: language !== 'All' ? language : undefined,
          topic: activeTopic || undefined,
          search: search.trim() || undefined,
        },
      });
      setData(res.data);
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load coding problems.'));
    } finally {
      setLoading(false);
    }
  }, [platform, difficulty, status, language, activeTopic, search]);

  useEffect(() => {
    const id = setTimeout(fetchProblems, 200);
    return () => clearTimeout(id);
  }, [fetchProblems]);

  const openCreate = (defaultPlatform = 'LeetCode') => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      platform: defaultPlatform,
      solvedAt: toDateInputValue(),
    });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingId(p._id);
    setForm({
      platform: p.platform,
      problemId: p.problemId || '',
      title: p.title,
      problemUrl: p.problemUrl || '',
      difficulty: p.difficulty || 'Medium',
      rating: p.rating ?? '',
      status: p.status || 'Solved',
      language: p.language || 'C++',
      topics: (p.topics || []).join(', '),
      timeComplexity: p.timeComplexity || '',
      spaceComplexity: p.spaceComplexity || '',
      code: p.code || '',
      notes: p.notes || '',
      solvedAt: toDateInputValue(p.solvedAt),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        rating: form.rating === '' ? null : Number(form.rating),
        topics: form.topics
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };
      if (editingId) {
        await api.put(`/problems/${editingId}`, payload);
        toast.success('Solution updated!');
      } else {
        await api.post('/problems', payload);
        toast.success('Solution saved!');
      }
      setModalOpen(false);
      fetchProblems();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to save solution.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/problems/${deleteTarget._id}`);
      toast.success('Problem removed.');
      setDeleteTarget(null);
      if (viewingProblem?._id === deleteTarget._id) setViewingProblem(null);
      fetchProblems();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to delete problem.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleCopyCode = async (problem) => {
    if (!problem?.code) {
      toast.error('No code saved for this problem.');
      return;
    }
    try {
      await navigator.clipboard.writeText(problem.code);
      setCopiedId(problem._id);
      toast.success('Code copied to clipboard!');
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      toast.error('Could not copy code.');
    }
  };

  const handleCodeTab = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const { selectionStart, selectionEnd, value } = e.target;
      const updated = `${value.slice(0, selectionStart)}  ${value.slice(selectionEnd)}`;
      setForm((f) => ({ ...f, code: updated }));
      requestAnimationFrame(() => {
        e.target.selectionStart = selectionStart + 2;
        e.target.selectionEnd = selectionStart + 2;
      });
    }
  };

  const handleExportCsv = () => {
    const rows = data?.problems || [];
    if (!rows.length) {
      toast.error('No solutions to export.');
      return;
    }
    downloadCsv(
      `pms-coding-practice-${toDateInputValue()}.csv`,
      [
        'Platform',
        'ID',
        'Title',
        'Difficulty',
        'Rating',
        'Status',
        'Language',
        'Topics',
        'Time Complexity',
        'Space Complexity',
        'URL',
        'Solved Date',
      ],
      rows.map((p) => [
        p.platform,
        p.problemId || '',
        p.title,
        p.difficulty,
        p.rating ?? '',
        p.status,
        p.language,
        (p.topics || []).join('; '),
        p.timeComplexity || '',
        p.spaceComplexity || '',
        p.problemUrl || '',
        p.solvedAt ? new Date(p.solvedAt).toISOString().slice(0, 10) : '',
      ])
    );
    toast.success('Coding log exported to CSV.');
  };

  const stats = data?.stats || {
    total: 0,
    leetcode: 0,
    codeforces: 0,
    solved: 0,
    revisit: 0,
    easy: 0,
    medium: 0,
    hard: 0,
  };
  const problems = data?.problems || [];
  const topics = data?.topics || [];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Code2}
        title="LeetCode & Codeforces"
        subtitle="Store your solutions, paste code snippets, track complexity, and keep revision notes."
        actions={
          <>
            <button type="button" onClick={handleExportCsv} className="btn-secondary">
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => openCreate(platform === 'Codeforces' ? 'Codeforces' : 'LeetCode')}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" />
              Add Solution
            </button>
          </>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Total Saved
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">{stats.total}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">
            LeetCode
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
            {stats.leetcode}
          </p>
          <p className="text-[11px] text-slate-400">
            E:{stats.easy} · M:{stats.medium} · H:{stats.hard}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-sky-600 dark:text-sky-400">
            Codeforces
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
            {stats.codeforces}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
            Solved
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">{stats.solved}</p>
        </div>
        <div className="card col-span-2 p-4 lg:col-span-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-violet-600 dark:text-violet-400">
            To Revisit
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
            {stats.revisit}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="card space-y-3 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {PLATFORMS.map((pl) => (
              <button
                key={pl}
                type="button"
                onClick={() => setPlatform(pl)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  platform === pl
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {pl}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-4 lg:flex lg:items-center">
            <div className="relative sm:col-span-2 lg:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search title, code, notes, topic..."
                className="input py-2 pl-9 text-xs"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="input py-2 text-xs lg:w-32"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
            >
              <option value="All">Difficulty</option>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              className="input py-2 text-xs lg:w-32"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="All">Status</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              className="input py-2 text-xs lg:w-32"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="All">Language</option>
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
        </div>

        {topics.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
            <span className="mr-1 text-xs font-medium text-slate-400">Topics:</span>
            {activeTopic && (
              <button
                type="button"
                onClick={() => setActiveTopic('')}
                className="rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-600 dark:bg-rose-500/15 dark:text-rose-400"
              >
                Clear #{activeTopic} ×
              </button>
            )}
            {topics.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setActiveTopic((prev) => (prev === t ? '' : t))}
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  activeTopic === t
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                #{t}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Problem List */}
      {loading ? (
        <LoadingSpinner label="Loading coding solutions..." />
      ) : !problems.length ? (
        <EmptyState
          icon={Code2}
          title="No solutions saved yet"
          description="Paste your first LeetCode or Codeforces solution along with approach notes and complexity."
          action={
            <div className="flex gap-2">
              <button type="button" onClick={() => openCreate('LeetCode')} className="btn-primary">
                <Plus className="h-4 w-4" />
                Add LeetCode
              </button>
              <button
                type="button"
                onClick={() => openCreate('Codeforces')}
                className="btn-secondary"
              >
                <Plus className="h-4 w-4" />
                Add Codeforces
              </button>
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {problems.map((p) => (
            <article
              key={p._id}
              className="card flex flex-col justify-between p-5 hover:-translate-y-0.5 hover:shadow-card-hover"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${PLATFORM_STYLE[p.platform] || PLATFORM_STYLE.Other}`}
                    >
                      {p.platform}
                    </span>
                    <span className={`badge ${DIFF_STYLE[p.difficulty] || DIFF_STYLE.Unrated}`}>
                      {p.platform === 'Codeforces' && p.rating ? `${p.rating}` : p.difficulty}
                    </span>
                    <span className={`badge ${STATUS_STYLE[p.status] || STATUS_STYLE.Solved}`}>
                      {p.status}
                    </span>
                    <span className="badge bg-slate-100 font-mono text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {p.language}
                    </span>
                  </div>

                  {p.problemUrl && (
                    <a
                      href={p.problemUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                      title="Open problem link"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>

                <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                  {p.problemId ? `${p.problemId}. ` : ''}
                  {p.title}
                </h3>

                {(p.timeComplexity || p.spaceComplexity) && (
                  <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {p.timeComplexity && `Time: ${p.timeComplexity}`}
                    {p.timeComplexity && p.spaceComplexity && '  ·  '}
                    {p.spaceComplexity && `Space: ${p.spaceComplexity}`}
                  </p>
                )}

                {p.notes && (
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {p.notes}
                  </p>
                )}

                {p.code && (
                  <pre className="mt-3 max-h-24 overflow-hidden rounded-xl bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-200">
                    <code>{p.code}</code>
                  </pre>
                )}

                {p.topics?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {p.topics.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setActiveTopic((prev) => (prev === t ? '' : t))}
                        className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-slate-800 dark:text-slate-300"
                      >
                        <Tag className="h-2.5 w-2.5" />#{t}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <span className="text-[11px] text-slate-400">{formatDate(p.solvedAt)}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setViewingProblem(p)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Code & Notes
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(p)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:hover:bg-slate-800"
                    title="Copy code"
                  >
                    {copiedId === p._id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:hover:bg-slate-800"
                    title="Edit"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(p)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:hover:bg-rose-500/10"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Problem Solution' : 'Add LeetCode / Codeforces Solution'}
        size="xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="label">Platform</label>
              <select
                className="input"
                value={form.platform}
                onChange={(e) => setForm((f) => ({ ...f, platform: e.target.value }))}
              >
                {FORM_PLATFORMS.map((pl) => (
                  <option key={pl} value={pl}>
                    {pl}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Problem # / ID</label>
              <input
                type="text"
                placeholder={form.platform === 'Codeforces' ? 'e.g., 1900C' : 'e.g., 1'}
                className="input"
                value={form.problemId}
                onChange={(e) => setForm((f) => ({ ...f, problemId: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Solved Date</label>
              <input
                type="date"
                className="input"
                value={form.solvedAt}
                onChange={(e) => setForm((f) => ({ ...f, solvedAt: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Problem Title</label>
              <input
                type="text"
                required
                placeholder="e.g., Two Sum, Anji's Binary Tree"
                className="input"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Problem URL (optional)</label>
              <input
                type="url"
                placeholder="https://leetcode.com/problems/..."
                className="input"
                value={form.problemUrl}
                onChange={(e) => setForm((f) => ({ ...f, problemUrl: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="label">Difficulty</label>
              <select
                className="input"
                value={form.difficulty}
                onChange={(e) => setForm((f) => ({ ...f, difficulty: e.target.value }))}
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">CF Rating (opt.)</label>
              <input
                type="number"
                min={0}
                max={4500}
                step={100}
                placeholder="e.g., 1400"
                className="input"
                value={form.rating}
                onChange={(e) => setForm((f) => ({ ...f, rating: e.target.value }))}
              />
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
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Language</label>
              <select
                className="input"
                value={form.language}
                onChange={(e) => setForm((f) => ({ ...f, language: e.target.value }))}
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="label">Topics (comma separated)</label>
              <input
                type="text"
                placeholder="dp, graphs, binary-search"
                className="input"
                value={form.topics}
                onChange={(e) => setForm((f) => ({ ...f, topics: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Time Complexity</label>
              <input
                type="text"
                placeholder="e.g., O(n log n)"
                className="input font-mono text-xs"
                value={form.timeComplexity}
                onChange={(e) => setForm((f) => ({ ...f, timeComplexity: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Space Complexity</label>
              <input
                type="text"
                placeholder="e.g., O(n)"
                className="input font-mono text-xs"
                value={form.spaceComplexity}
                onChange={(e) => setForm((f) => ({ ...f, spaceComplexity: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="label">Paste Solution Code</label>
            <textarea
              rows={9}
              onKeyDown={handleCodeTab}
              spellCheck={false}
              placeholder="// Paste your C++, Java, Python, or JS solution here..."
              className="input bg-slate-950 font-mono text-xs leading-relaxed text-slate-100 placeholder-slate-500 focus:border-indigo-400 dark:bg-slate-950"
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
            />
          </div>

          <div>
            <label className="label">Notes / Intuition / Edge Cases</label>
            <textarea
              rows={4}
              placeholder="Write your approach, key observation, mistakes to avoid, or alternative solutions..."
              className="input resize-y"
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Save Solution'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Code & Notes Viewer Modal */}
      <Modal
        open={Boolean(viewingProblem)}
        onClose={() => setViewingProblem(null)}
        title={
          viewingProblem
            ? `${viewingProblem.problemId ? `${viewingProblem.problemId}. ` : ''}${viewingProblem.title}`
            : 'Solution'
        }
        subtitle={
          viewingProblem
            ? `${viewingProblem.platform} · ${viewingProblem.language} · ${
                viewingProblem.platform === 'Codeforces' && viewingProblem.rating
                  ? `Rating ${viewingProblem.rating}`
                  : viewingProblem.difficulty
              } · ${viewingProblem.status}`
            : ''
        }
        size="xl"
      >
        {viewingProblem && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                {viewingProblem.timeComplexity && (
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 dark:bg-slate-800">
                    Time: {viewingProblem.timeComplexity}
                  </span>
                )}
                {viewingProblem.spaceComplexity && (
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 dark:bg-slate-800">
                    Space: {viewingProblem.spaceComplexity}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                {viewingProblem.problemUrl && (
                  <a
                    href={viewingProblem.problemUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary py-1.5 text-xs"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open Problem
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleCopyCode(viewingProblem)}
                  className="btn-primary py-1.5 text-xs"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Code
                </button>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Solution Code ({viewingProblem.language})
              </h4>
              {viewingProblem.code ? (
                <div className="max-h-[42vh] overflow-auto rounded-2xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
                  {viewingProblem.code.split('\n').map((line, i) => (
                    <div key={i} className="flex gap-4">
                      <span className="w-7 shrink-0 select-none text-right text-slate-600">
                        {i + 1}
                      </span>
                      <span className="whitespace-pre">{line || ' '}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-400 dark:bg-slate-800/50">
                  No code pasted yet.
                </p>
              )}
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Notes & Approach
              </h4>
              <div className="whitespace-pre-wrap rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                {viewingProblem.notes || 'No notes added for this problem.'}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Solution"
        message={`Delete "${deleteTarget?.title}" and its saved code/notes permanently?`}
      />
    </div>
  );
};

export default CodingPracticePage;
