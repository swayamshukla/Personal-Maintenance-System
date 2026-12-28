import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FolderPlus,
  Image as ImageIcon,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { fetchProtectedBlob, getApiError } from '../api/client';
import { formatBytes, formatDate } from '../utils/format';
import AuthImage from '../components/AuthImage';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

const PicturesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [pictures, setPictures] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedAlbum, setSelectedAlbum] = useState('All');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    title: '',
    description: '',
    album: 'General',
    files: [],
  });

  const [lightboxIdx, setLightboxIdx] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchPictures = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/pictures', {
        params: {
          search: search.trim() || undefined,
          album: selectedAlbum !== 'All' ? selectedAlbum : undefined,
        },
      });
      setPictures(res.data.pictures || []);
      setAlbums(res.data.albums || []);
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load pictures.'));
    } finally {
      setLoading(false);
    }
  }, [search, selectedAlbum]);

  useEffect(() => {
    const id = setTimeout(fetchPictures, 220);
    return () => clearTimeout(id);
  }, [fetchPictures]);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setUploadOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Keyboard navigation in lightbox
  useEffect(() => {
    if (lightboxIdx === null) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') {
        setLightboxIdx((i) => (i === null ? null : (i + 1) % pictures.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIdx((i) => (i === null ? null : (i - 1 + pictures.length) % pictures.length));
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxIdx, pictures.length]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!uploadForm.files.length) {
      toast.error('Please select at least one image.');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      uploadForm.files.forEach((file) => fd.append('files', file));
      fd.append('title', uploadForm.title.trim());
      fd.append('description', uploadForm.description.trim());
      fd.append('album', uploadForm.album.trim() || 'General');

      const res = await api.post('/pictures', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(res.data.message || 'Pictures uploaded!');
      setUploadOpen(false);
      setUploadForm({ title: '', description: '', album: 'General', files: [] });
      fetchPictures();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to upload pictures.'));
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (pic) => {
    try {
      if (pic.storageProvider === 'cloudinary' && pic.fileUrl) {
        window.open(pic.fileUrl, '_blank', 'noopener,noreferrer');
        return;
      }
      const blob = await fetchProtectedBlob(`/pictures/${pic._id}/file`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = pic.originalName || `${pic.title}.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(getApiError(err, 'Download failed.'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/pictures/${deleteTarget._id}`);
      toast.success('Picture deleted.');
      setDeleteTarget(null);
      setLightboxIdx(null);
      fetchPictures();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to delete picture.'));
    } finally {
      setDeleting(false);
    }
  };

  const activePic = lightboxIdx !== null ? pictures[lightboxIdx] : null;
  const allAlbumOptions = ['All', ...albums];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Picture Gallery
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Upload multiple photos, organize them into albums, and view in full screen.
          </p>
        </div>
        <button type="button" onClick={() => setUploadOpen(true)} className="btn-primary">
          <Upload className="h-4 w-4" />
          Upload Pictures
        </button>
      </div>

      {/* Filters */}
      <div className="card flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 md:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search pictures or albums..."
            className="input pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {allAlbumOptions.map((album) => (
            <button
              key={album}
              type="button"
              onClick={() => setSelectedAlbum(album)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedAlbum === album
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {album}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading gallery..." />
      ) : !pictures.length ? (
        <EmptyState
          icon={ImageIcon}
          title="No pictures yet"
          description={
            search || selectedAlbum !== 'All'
              ? 'No photos match your current filter.'
              : 'Upload one or multiple images to start building your personal gallery.'
          }
          action={
            <button type="button" onClick={() => setUploadOpen(true)} className="btn-primary">
              <Upload className="h-4 w-4" />
              Upload Pictures
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {pictures.map((pic, index) => (
            <div
              key={pic._id}
              className="card group overflow-hidden hover:-translate-y-0.5 hover:shadow-card-hover"
            >
              <button
                type="button"
                onClick={() => setLightboxIdx(index)}
                className="relative block aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800"
              >
                <AuthImage
                  picture={pic}
                  alt={pic.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute left-2.5 top-2.5 rounded-full bg-slate-950/65 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                  {pic.album}
                </span>
              </button>
              <div className="flex items-start justify-between gap-2 p-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {pic.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">{formatDate(pic.uploadDate)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(pic)}
                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                  title="Delete picture"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload Pictures"
        subtitle="Select up to 10 images (JPG, PNG, WEBP, GIF — max 10 MB each)"
      >
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="label" htmlFor="pic-files">
              Images
            </label>
            <input
              id="pic-files"
              type="file"
              required
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="input file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-600 hover:file:bg-indigo-100 dark:file:bg-indigo-500/15 dark:file:text-indigo-300"
              onChange={(e) =>
                setUploadForm((f) => ({ ...f, files: Array.from(e.target.files || []) }))
              }
            />
            {uploadForm.files.length > 0 && (
              <p className="mt-1.5 text-xs text-indigo-600 dark:text-indigo-400">
                {uploadForm.files.length} image{uploadForm.files.length > 1 ? 's' : ''} selected
              </p>
            )}
          </div>

          <div>
            <label className="label" htmlFor="pic-album">
              Album / Category
            </label>
            <div className="relative">
              <FolderPlus className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="pic-album"
                type="text"
                list="pms-album-suggestions"
                placeholder="e.g., Travel, Fitness, Memories, General"
                className="input pl-10"
                value={uploadForm.album}
                onChange={(e) => setUploadForm((f) => ({ ...f, album: e.target.value }))}
              />
              <datalist id="pms-album-suggestions">
                {['General', 'Travel', 'Fitness', 'Family', 'College', 'Events', ...albums].map(
                  (a, idx, arr) =>
                    arr.indexOf(a) === idx ? <option key={a} value={a} /> : null
                )}
              </datalist>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="pic-title">
              Title (optional)
            </label>
            <input
              id="pic-title"
              type="text"
              placeholder="Leave blank to use file names"
              className="input"
              value={uploadForm.title}
              onChange={(e) => setUploadForm((f) => ({ ...f, title: e.target.value }))}
            />
          </div>

          <div>
            <label className="label" htmlFor="pic-desc">
              Caption / Description (optional)
            </label>
            <textarea
              id="pic-desc"
              rows={2}
              placeholder="Add a note about these photos..."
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

      {/* Full-Screen Lightbox */}
      {activePic && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 p-4 text-white backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setLightboxIdx(null);
          }}
        >
          <div className="flex items-center justify-between pb-3">
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold">{activePic.title}</h3>
              <p className="text-xs text-slate-400">
                {activePic.album} · {formatDate(activePic.uploadDate)} · {formatBytes(activePic.size)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleDownload(activePic)}
                className="rounded-xl bg-white/10 p-2 text-white hover:bg-white/20"
                title="Download"
              >
                <Download className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(activePic)}
                className="rounded-xl bg-rose-500/20 p-2 text-rose-300 hover:bg-rose-500/30"
                title="Delete"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                className="rounded-xl bg-white/10 p-2 text-white hover:bg-white/20"
                title="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="relative flex flex-1 items-center justify-center overflow-hidden">
            {pictures.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIdx((i) => (i - 1 + pictures.length) % pictures.length)
                }
                className="absolute left-2 z-10 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/25"
                aria-label="Previous picture"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}

            <AuthImage
              picture={activePic}
              alt={activePic.title}
              className="max-h-[78vh] max-w-[90vw] rounded-xl object-contain"
            />

            {pictures.length > 1 && (
              <button
                type="button"
                onClick={() => setLightboxIdx((i) => (i + 1) % pictures.length)}
                className="absolute right-2 z-10 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/25"
                aria-label="Next picture"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </div>

          {activePic.description && (
            <p className="mt-3 text-center text-sm text-slate-300">{activePic.description}</p>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Picture"
        message={`Delete "${deleteTarget?.title}" permanently from your gallery?`}
      />
    </div>
  );
};

export default PicturesPage;
