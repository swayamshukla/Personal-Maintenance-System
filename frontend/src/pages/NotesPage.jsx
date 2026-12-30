import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Copy,
  Eye,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  StickyNote,
  Tag,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getApiError } from '../api/client';
import { formatDateTime } from '../utils/format';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

const CATEGORIES = ['All', 'Personal', 'Study', 'Work', 'Ideas', 'Health', 'Finance', 'Other'];
const NOTE_CATEGORIES = CATEGORIES.slice(1);

const EMPTY_FORM = {
  title: '',
  content: '',
  category: 'Personal',
  tags: '',
  isPinned: false,
};

const NotesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [notes, setNotes] = useState([]);
  const [allTags, setAllTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [activeTag, setActiveTag] = useState('');
  const [sortBy, setSortBy] = useState('updated');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [readingNote, setReadingNote] = useState(null);

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/notes', {
        params: {
          search: search.trim() || undefined,
          category: category !== 'All' ? category : undefined,
          tag: activeTag || undefined,
        },
      });
      setNotes(res.data.notes || []);
      setAllTags(res.data.tags || []);
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load notes.'));
    } finally {
      setLoading(false);
    }
  }, [search, category, activeTag]);

  useEffect(() => {
    const id = setTimeout(fetchNotes, 220);
    return () => clearTimeout(id);
  }, [fetchNotes]);

  const openCreateModal = useCallback(() => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }, []);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      openCreateModal();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, openCreateModal]);

  const openEditModal = (note) => {
    setEditingId(note._id);
    setForm({
      title: note.title,
      content: note.content,
      category: note.category,
      tags: (note.tags || []).join(', '),
      isPinned: Boolean(note.isPinned),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        content: form.content,
        category: form.category,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        isPinned: form.isPinned,
      };
      if (editingId) {
        await api.put(`/notes/${editingId}`, payload);
        toast.success('Note updated!');
      } else {
        await api.post('/notes', payload);
        toast.success('Note created!');
      }
      setModalOpen(false);
      fetchNotes();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to save note.'));
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePin = async (note) => {
    try {
      const res = await api.patch(`/notes/${note._id}/pin`);
      toast.success(res.data.message);
      fetchNotes();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to update pin status.'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/notes/${deleteTarget._id}`);
      toast.success('Note deleted.');
      setDeleteTarget(null);
      fetchNotes();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to delete note.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleCopyNote = async (note) => {
    try {
      await navigator.clipboard.writeText(`${note.title}\n\n${note.content}`);
      toast.success('Note copied to clipboard.');
    } catch {
      toast.error('Could not copy note.');
    }
  };

  const sortNotes = (list) => {
    const copy = [...list];
    if (sortBy === 'created') {
      return copy.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    if (sortBy === 'title') {
      return copy.sort((a, b) => a.title.localeCompare(b.title));
    }
    return copy.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  };

  const pinnedNotes = sortNotes(notes.filter((n) => n.isPinned));
  const regularNotes = sortNotes(notes.filter((n) => !n.isPinned));

  const renderNoteCard = (note) => (
    <article
      key={note._id}
      className={`card flex flex-col justify-between p-5 hover:-translate-y-0.5 hover:shadow-card-hover ${
        note.isPinned ? 'border-indigo-300/80 ring-1 ring-indigo-500/10 dark:border-indigo-500/40' : ''
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <span className="badge bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
            {note.category}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleTogglePin(note)}
              className={`rounded-lg p-1.5 transition-colors ${
                note.isPinned
                  ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
              title={note.isPinned ? 'Unpin note' : 'Pin note'}
            >
              {note.isPinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setReadingNote(note)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              title="Read full note"
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleCopyNote(note)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              title="Copy note"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => openEditModal(note)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              title="Edit note"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(note)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
              title="Delete note"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">{note.title}</h3>
        <p className="mt-2 line-clamp-5 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {note.content}
        </p>

        {note.tags?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {note.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag((prev) => (prev === tag ? '' : tag))}
                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
              >
                <Tag className="h-2.5 w-2.5" />#{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-0.5 border-t border-slate-100 pt-3 text-[11px] text-slate-400 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <span>Created: {formatDateTime(note.createdAt)}</span>
          <span className="font-medium text-indigo-500/80 dark:text-indigo-400/80">
            {Math.max(1, Math.ceil((note.content || '').trim().split(/\s+/).filter(Boolean).length / 200))} min read
          </span>
        </div>
        <span>Updated: {formatDateTime(note.updatedAt)}</span>
      </div>
    </article>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Notes</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Capture thoughts, study summaries, and ideas with categories, tags, and pinning.
          </p>
        </div>
        <button type="button" onClick={openCreateModal} className="btn-primary">
          <Plus className="h-4 w-4" />
          New Note
        </button>
      </div>

      {/* Filters */}
      <div className="card space-y-3 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 md:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search notes, content, or tags..."
                className="input pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              aria-label="Sort notes"
              className="input sm:w-44"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="updated">Recently Updated</option>
              <option value="created">Newest Created</option>
              <option value="title">Title (A–Z)</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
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

        {allTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
            <span className="mr-1 text-xs font-medium text-slate-400">Tags:</span>
            {activeTag && (
              <button
                type="button"
                onClick={() => setActiveTag('')}
                className="rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-600 dark:bg-rose-500/15 dark:text-rose-400"
              >
                Clear #{activeTag} ×
              </button>
            )}
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag((prev) => (prev === tag ? '' : tag))}
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  activeTag === tag
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading notes..." />
      ) : !notes.length ? (
        <EmptyState
          icon={StickyNote}
          title="No notes found"
          description={
            search || category !== 'All' || activeTag
              ? 'Try clearing your search or filters.'
              : 'Create your first note to start organizing ideas and reminders.'
          }
          action={
            <button type="button" onClick={openCreateModal} className="btn-primary">
              <Plus className="h-4 w-4" />
              Create Note
            </button>
          }
        />
      ) : (
        <div className="space-y-6">
          {pinnedNotes.length > 0 && (
            <section className="space-y-3">
              <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                <Pin className="h-3.5 w-3.5" /> Pinned ({pinnedNotes.length})
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {pinnedNotes.map(renderNoteCard)}
              </div>
            </section>
          )}
          {regularNotes.length > 0 && (
            <section className="space-y-3">
              {pinnedNotes.length > 0 && (
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Others ({regularNotes.length})
                </h2>
              )}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {regularNotes.map(renderNoteCard)}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Note' : 'New Note'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label" htmlFor="note-title">
              Title
            </label>
            <input
              id="note-title"
              type="text"
              required
              placeholder="Note title..."
              className="input"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="note-cat">
                Category
              </label>
              <select
                id="note-cat"
                className="input"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                {NOTE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="note-tags">
                Tags (comma separated)
              </label>
              <input
                id="note-tags"
                type="text"
                placeholder="exam, react, urgent"
                className="input"
                value={form.tags}
                onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="note-content">
              Content
            </label>
            <textarea
              id="note-content"
              rows={7}
              required
              placeholder="Write your note here..."
              className="input resize-y"
              value={form.content}
              onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              checked={form.isPinned}
              onChange={(e) => setForm((f) => ({ ...f, isPinned: e.target.checked }))}
            />
            Pin this note to the top
          </label>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Note'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(readingNote)}
        onClose={() => setReadingNote(null)}
        title={readingNote?.title || 'Note'}
        subtitle={
          readingNote
            ? `${readingNote.category} · ${readingNote.content.trim().split(/\s+/).filter(Boolean).length} words · ${readingNote.content.length} chars`
            : ''
        }
        size="lg"
      >
        {readingNote && (
          <div className="space-y-4">
            <div className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
              {readingNote.content}
            </div>
            {readingNote.tags?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {readingNote.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-400 dark:border-slate-800">
              <span>Updated {formatDateTime(readingNote.updatedAt)}</span>
              <button
                type="button"
                onClick={() => handleCopyNote(readingNote)}
                className="btn-secondary py-1.5 text-xs"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Text
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Note"
        message={`Delete "${deleteTarget?.title}" permanently?`}
      />
    </div>
  );
};

export default NotesPage;
