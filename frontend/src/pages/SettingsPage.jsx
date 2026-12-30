import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Download, KeyRound, Palette, ShieldAlert, Trash2, User } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { fetchProtectedBlob, getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { formatDate } from '../utils/format';
import Modal from '../components/Modal';

const SettingsPage = () => {
  const { user, updateUser, logout } = useAuth();
  const { accent, setAccent, accentPresets, isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleExportBackup = async () => {
    setExporting(true);
    try {
      const blob = await fetchProtectedBlob('/export/json');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pms-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Full JSON backup downloaded!');
    } catch (err) {
      toast.error(getApiError(err, 'Failed to export backup.'));
    } finally {
      setExporting(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || name.trim().length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await api.put('/auth/profile', { name: name.trim() });
      updateUser(res.data.user);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(getApiError(err, 'Failed to update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwords.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await api.put('/auth/password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      toast.success('Password updated successfully!');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(getApiError(err, 'Failed to change password.'));
    } finally {
      setSavingPassword(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (!deletePassword) {
      toast.error('Please enter your password to confirm.');
      return;
    }
    setDeletingAccount(true);
    try {
      await api.delete('/auth/account', { data: { password: deletePassword } });
      toast.success('Your account and data have been permanently deleted.');
      logout();
      navigate('/register', { replace: true });
    } catch (err) {
      toast.error(getApiError(err, 'Failed to delete account.'));
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Account Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your personal profile, security credentials, and account data.
        </p>
      </div>

      {/* Profile */}
      <section className="card p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Profile</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Member since {formatDate(user?.createdAt)}
            </p>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="settings-name">
                Full Name
              </label>
              <input
                id="settings-name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="settings-email">
                Email Address
              </label>
              <input
                id="settings-email"
                type="email"
                disabled
                className="input cursor-not-allowed opacity-70"
                value={user?.email || ''}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={savingProfile} className="btn-primary">
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </section>

      {/* Change Password */}
      <section className="card p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Change Password
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Use at least 6 characters for your new password.
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="curr-pw">
              Current Password
            </label>
            <input
              id="curr-pw"
              type="password"
              required
              autoComplete="current-password"
              className="input"
              value={passwords.currentPassword}
              onChange={(e) =>
                setPasswords((p) => ({ ...p, currentPassword: e.target.value }))
              }
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="new-pw">
                New Password
              </label>
              <input
                id="new-pw"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                className="input"
                value={passwords.newPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
              />
            </div>
            <div>
              <label className="label" htmlFor="confirm-pw">
                Confirm New Password
              </label>
              <input
                id="confirm-pw"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                className="input"
                value={passwords.confirmPassword}
                onChange={(e) =>
                  setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={savingPassword} className="btn-primary">
              {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </section>

      {/* Appearance */}
      <section className="card p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400">
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Appearance</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Personalize your theme mode and accent palette.
              </p>
            </div>
          </div>
          <button type="button" onClick={toggleTheme} className="btn-secondary py-2 text-xs">
            {isDark ? 'Switch to Light' : 'Switch to Dark'}
          </button>
        </div>

        <div className="flex flex-wrap gap-3">
          {accentPresets.map((preset) => {
            const active = accent === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setAccent(preset.id);
                  toast.success(`Accent switched to ${preset.name}`);
                }}
                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'border-slate-900 bg-slate-50 shadow-sm dark:border-white dark:bg-slate-800'
                    : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
                }`}
              >
                <span
                  className="flex h-5 w-5 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: preset.swatch }}
                >
                  {active && <Check className="h-3 w-3" />}
                </span>
                <span className="text-slate-700 dark:text-slate-200">{preset.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Data Export */}
      <section className="card p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
              <Download className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Export Personal Data
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Download a portable JSON backup containing all your notes, tasks, habits, workouts,
                work sessions, expenses, and file metadata.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleExportBackup}
            disabled={exporting}
            className="btn-secondary shrink-0"
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Exporting...' : 'Download JSON'}
          </button>
        </div>
      </section>

      {/* Danger Zone */}
      <section className="card border-rose-200 p-6 dark:border-rose-500/30">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Delete Account
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Permanently remove your account, uploaded documents, pictures, notes, work
                sessions, workouts, and activity history. This cannot be undone.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setDeletePassword('');
              setDeleteOpen(true);
            }}
            className="btn-danger shrink-0"
          >
            <Trash2 className="h-4 w-4" />
            Delete Account
          </button>
        </div>
      </section>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Confirm Account Deletion"
        subtitle="Enter your password to permanently erase all your data."
        size="sm"
      >
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          <div>
            <label className="label" htmlFor="delete-pw">
              Password
            </label>
            <input
              id="delete-pw"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Enter your password"
              className="input"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setDeleteOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={deletingAccount} className="btn-danger">
              {deletingAccount ? 'Deleting...' : 'Permanently Delete'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default SettingsPage;
