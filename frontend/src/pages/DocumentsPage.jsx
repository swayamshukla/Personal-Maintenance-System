import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Download,
  Eye,
  FileText,
  Pencil,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { fetchProtectedBlob, getApiError } from '../api/client';
import { formatBytes, formatDate, getFileExtension, toDateInputValue } from '../utils/format';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

const CATEGORIES = ['All', 'Personal', 'Academic', 'Professional', 'Financial', 'Other'];
const UPLOAD_CATEGORIES = CATEGORIES.slice(1);

const EXT_STYLE = {
  PDF: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
  DOCX: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
  PPTX: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
};

const DocumentsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [sortBy, setSortBy] = useState('newest');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    title: '',
    description: '',
    category: 'Personal',
    uploadDate: toDateInputValue(),
    file: null,
  });

  const [editDoc, setEditDoc] = useState(null);
  const [editSaving, setEditSaving] = useState(false);

  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/documents', {
        params: {
          search: search.trim() || undefined,
          category: category !== 'All' ? category : undefined,
        },
      });
      setDocuments(res.data.documents || []);
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load documents.'));
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    const id = setTimeout(fetchDocuments, 220);
    return () => clearTimeout(id);
  }, [fetchDocuments]);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setUploadOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadForm.file) {
      toast.error('Please select a PDF, DOCX, or PPTX file.');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', uploadForm.file);
      fd.append('title', uploadForm.title.trim() || uploadForm.file.name);
      fd.append('description', uploadForm.description.trim());
      fd.append('category', uploadForm.category);
      fd.append('uploadDate', uploadForm.uploadDate);

      await api.post('/documents', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Document uploaded successfully!');
      setUploadOpen(false);
      setUploadForm({
        title: '',
        description: '',
        category: 'Personal',
        uploadDate: toDateInputValue(),
        file: null,
      });
      fetchDocuments();
    } catch (err) {
      toast.error(getApiError(err, 'Document upload failed.'));
    } finally {
      setUploading(false);
    }
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    if (!editDoc) return;
    setEditSaving(true);
    try {
      await api.put(`/documents/${editDoc._id}`, {
        title: editDoc.title,
        description: editDoc.description,
        category: editDoc.category,
      });
      toast.success('Document updated!');
      setEditDoc(null);
      fetchDocuments();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to update document.'));
    } finally {
      setEditSaving(false);
    }
  };

  const handleDownload = async (doc) => {
    try {
      if (doc.storageProvider === 'cloudinary' && doc.fileUrl) {
        window.open(doc.fileUrl, '_blank', 'noopener,noreferrer');
        return;
      }
      const blob = await fetchProtectedBlob(`/documents/${doc._id}/file?download=true`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.originalName || `${doc.title}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(getApiError(err, 'Failed to download document.'));
    }
  };

  const handlePreview = async (doc) => {
    setPreviewDoc(doc);
    setPreviewUrl('');
    const ext = getFileExtension(doc.originalName);
    if (ext !== 'PDF') return;

    setPreviewLoading(true);
    try {
      if (doc.storageProvider === 'cloudinary' && doc.fileUrl) {
        setPreviewUrl(doc.fileUrl);
      } else {
        const blob = await fetchProtectedBlob(`/documents/${doc._id}/file`);
        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
      }
    } catch (err) {
      toast.error(getApiError(err, 'Could not load document preview.'));
    } finally {
      setPreviewLoading(false);
    }
  };

  const closePreview = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewDoc(null);
    setPreviewUrl('');
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/documents/${deleteTarget._id}`);
      toast.success('Document deleted.');
      setDeleteTarget(null);
      fetchDocuments();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to delete document.'));
    } finally {
      setDeleting(false);
    }
  };

  const sortedDocuments = [...documents].sort((a, b) => {
    if (sortBy === 'oldest') return new Date(a.uploadDate) - new Date(b.uploadDate);
    if (sortBy === 'title') return a.title.localeCompare(b.title);
    if (sortBy === 'size') return (b.size || 0) - (a.size || 0);
    return new Date(b.uploadDate) - new Date(a.uploadDate);
  });

  const totalBytes = documents.reduce((sum, d) => sum + (d.size || 0), 0);
  const typeCounts = documents.reduce(
    (acc, d) => {
      const ext = getFileExtension(d.originalName);
      acc[ext] = (acc[ext] || 0) + 1;
      return acc;
    },
    { PDF: 0, DOCX: 0, PPTX: 0 }
  );
  const quotaBytes = 100 * 1024 * 1024; // 100 MB visual indicator
  const storagePct = Math.min(100, Math.round((totalBytes / quotaBytes) * 100));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Documents
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Securely store, organize, preview, and download your PDF, DOCX, and PPTX files.
          </p>
        </div>
        <button type="button" onClick={() => setUploadOpen(true)} className="btn-primary">
          <Upload className="h-4 w-4" />
          Upload Document
        </button>
      </div>

      {/* Storage & File Type Summary */}
      {documents.length > 0 && (
        <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="badge bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
              {typeCounts.PDF || 0} PDF
            </span>
            <span className="badge bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              {typeCounts.DOCX || 0} DOCX
            </span>
            <span className="badge bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
              {typeCounts.PPTX || 0} PPTX
            </span>
          </div>
          <div className="flex w-full items-center gap-3 sm:max-w-xs">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-blue-500"
                style={{ width: `${Math.max(2, storagePct)}%` }}
              />
            </div>
            <span className="shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400">
              {formatBytes(totalBytes)} / 100 MB
            </span>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1 md:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by title, filename, or description..."
              className="input pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            aria-label="Sort documents"
            className="input sm:w-40"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="title">Title (A–Z)</option>
            <option value="size">Largest Size</option>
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

      {/* List */}
      {loading ? (
        <LoadingSpinner label="Loading documents..." />
      ) : !documents.length ? (
        <EmptyState
          icon={FileText}
          title="No documents found"
          description={
            search || category !== 'All'
              ? 'Try clearing your search query or switching categories.'
              : 'Upload your first PDF, DOCX, or PPTX file to keep everything organized.'
          }
          action={
            <button type="button" onClick={() => setUploadOpen(true)} className="btn-primary">
              <Upload className="h-4 w-4" />
              Upload Document
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sortedDocuments.map((doc) => {
            const ext = getFileExtension(doc.originalName);
            const extBadge = EXT_STYLE[ext] || 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
            return (
              <div key={doc._id} className="card flex flex-col justify-between p-5 hover:shadow-card-hover">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${extBadge}`}>
                      {ext}
                    </div>
                    <span className="badge bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                      {doc.category}
                    </span>
                  </div>
                  <h3 className="mt-4 truncate text-base font-semibold text-slate-900 dark:text-white">
                    {doc.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                    {doc.description || doc.originalName}
                  </p>
                  <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                    <span>{formatDate(doc.uploadDate)}</span>
                    <span>{formatBytes(doc.size)}</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-1.5 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => handlePreview(doc)}
                    className="btn-secondary flex-1 py-2 text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(doc)}
                    className="btn-secondary flex-1 py-2 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditDoc({ ...doc })}
                    className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    title="Edit details"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(doc)}
                    className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:hover:border-rose-500/30 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                    title="Delete document"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload Document"
        subtitle="Supported formats: PDF, DOCX, PPTX (max 20 MB)"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="doc-file">
              File
            </label>
            <label
              htmlFor="doc-file"
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const f = e.dataTransfer.files?.[0];
                if (f) {
                  setUploadForm((prev) => ({
                    ...prev,
                    file: f,
                    title: prev.title || f.name.replace(/\.[^.]+$/, ''),
                  }));
                }
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
                dragActive
                  ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/10'
                  : 'border-slate-200 bg-slate-50/60 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800/40'
              }`}
            >
              <Upload className="h-6 w-6 text-indigo-500" />
              <p className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                {uploadForm.file
                  ? `${uploadForm.file.name} (${formatBytes(uploadForm.file.size)})`
                  : 'Drag & drop a PDF, DOCX, or PPTX here, or click to browse'}
              </p>
              <input
                id="doc-file"
                type="file"
                className="sr-only"
                accept=".pdf,.docx,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setUploadForm((prev) => ({
                    ...prev,
                    file: f,
                    title: prev.title || (f ? f.name.replace(/\.[^.]+$/, '') : ''),
                  }));
                }}
              />
            </label>
          </div>

          <div>
            <label className="label" htmlFor="doc-title">
              Title
            </label>
            <input
              id="doc-title"
              type="text"
              required
              placeholder="e.g., Semester 4 Notes"
              className="input"
              value={uploadForm.title}
              onChange={(e) => setUploadForm((f) => ({ ...f, title: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="doc-cat">
                Category
              </label>
              <select
                id="doc-cat"
                className="input"
                value={uploadForm.category}
                onChange={(e) => setUploadForm((f) => ({ ...f, category: e.target.value }))}
              >
                {UPLOAD_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="doc-date">
                Upload Date
              </label>
              <input
                id="doc-date"
                type="date"
                className="input"
                value={uploadForm.uploadDate}
                onChange={(e) => setUploadForm((f) => ({ ...f, uploadDate: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="doc-desc">
              Description
            </label>
            <textarea
              id="doc-desc"
              rows={3}
              placeholder="Optional description or summary..."
              className="input resize-none"
              value={uploadForm.description}
              onChange={(e) => setUploadForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setUploadOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={uploading} className="btn-primary">
              {uploading ? 'Uploading...' : 'Upload'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal open={Boolean(editDoc)} onClose={() => setEditDoc(null)} title="Edit Document">
        {editDoc && (
          <form onSubmit={handleEditSave} className="space-y-4">
            <div>
              <label className="label">Title</label>
              <input
                type="text"
                required
                className="input"
                value={editDoc.title}
                onChange={(e) => setEditDoc((d) => ({ ...d, title: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Category</label>
              <select
                className="input"
                value={editDoc.category}
                onChange={(e) => setEditDoc((d) => ({ ...d, category: e.target.value }))}
              >
                {UPLOAD_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Description</label>
              <textarea
                rows={3}
                className="input resize-none"
                value={editDoc.description || ''}
                onChange={(e) => setEditDoc((d) => ({ ...d, description: e.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setEditDoc(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={editSaving} className="btn-primary">
                {editSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Preview Modal */}
      <Modal
        open={Boolean(previewDoc)}
        onClose={closePreview}
        title={previewDoc?.title || 'Document Preview'}
        subtitle={
          previewDoc
            ? `${previewDoc.originalName} · ${formatBytes(previewDoc.size)} · ${formatDate(previewDoc.uploadDate)}`
            : ''
        }
        size="xl"
      >
        {previewDoc && (
          <div className="space-y-4">
            {getFileExtension(previewDoc.originalName) === 'PDF' ? (
              previewLoading ? (
                <LoadingSpinner label="Preparing PDF preview..." />
              ) : previewUrl ? (
                <iframe
                  src={previewUrl}
                  title={previewDoc.title}
                  className="h-[65vh] w-full rounded-xl border border-slate-200 dark:border-slate-700"
                />
              ) : (
                <p className="py-10 text-center text-sm text-slate-500">
                  Preview unavailable. You can download the file below.
                </p>
              )
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center dark:border-slate-700 dark:bg-slate-800/60">
                <FileText className="mx-auto h-10 w-10 text-indigo-500" />
                <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                  Inline browser preview is available for PDF files.
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {previewDoc.description || 'Download this document to view it in Office or Google Docs.'}
                </p>
                <button
                  type="button"
                  onClick={() => handleDownload(previewDoc)}
                  className="btn-primary mt-5"
                >
                  <Download className="h-4 w-4" />
                  Download {getFileExtension(previewDoc.originalName)}
                </button>
              </div>
            )}
            <div className="flex justify-end">
              <button type="button" onClick={() => handleDownload(previewDoc)} className="btn-secondary">
                <Download className="h-4 w-4" />
                Download File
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
        title="Delete Document"
        message={`Delete "${deleteTarget?.title}"? The stored file will also be permanently removed.`}
      />
    </div>
  );
};

export default DocumentsPage;
