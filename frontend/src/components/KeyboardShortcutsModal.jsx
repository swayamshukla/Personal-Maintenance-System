import React from 'react';
import Modal from './Modal';

const SHORTCUTS = [
  { keys: ['Ctrl', 'K'], desc: 'Open global search command palette' },
  { keys: ['?'], desc: 'Toggle keyboard shortcuts guide' },
  { keys: ['Esc'], desc: 'Close active modal, search, or lightbox' },
  { keys: ['←', '→'], desc: 'Navigate pictures in full-screen lightbox' },
];

const KeyboardShortcutsModal = ({ open, onClose }) => (
  <Modal
    open={open}
    onClose={onClose}
    title="Keyboard Shortcuts"
    subtitle="Navigate faster across PMS."
    size="sm"
  >
    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
      {SHORTCUTS.map((s) => (
        <li key={s.desc} className="flex items-center justify-between gap-4 py-3 text-sm">
          <span className="text-slate-600 dark:text-slate-300">{s.desc}</span>
          <div className="flex shrink-0 items-center gap-1">
            {s.keys.map((k) => (
              <kbd
                key={k}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {k}
              </kbd>
            ))}
          </div>
        </li>
      ))}
    </ul>
  </Modal>
);

export default KeyboardShortcutsModal;
