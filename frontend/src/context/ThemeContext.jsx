import React, { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);

export const ACCENT_PRESETS = [
  {
    id: 'indigo',
    name: 'Indigo',
    swatch: '#6366f1',
    from: '#4f46e5',
    to: '#2563eb',
    soft: 'rgba(99, 102, 241, 0.12)',
    ring: 'rgba(99, 102, 241, 0.35)',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    swatch: '#10b981',
    from: '#059669',
    to: '#0d9488',
    soft: 'rgba(16, 185, 129, 0.12)',
    ring: 'rgba(16, 185, 129, 0.35)',
  },
  {
    id: 'violet',
    name: 'Violet',
    swatch: '#8b5cf6',
    from: '#7c3aed',
    to: '#c026d3',
    soft: 'rgba(139, 92, 246, 0.12)',
    ring: 'rgba(139, 92, 246, 0.35)',
  },
  {
    id: 'ocean',
    name: 'Ocean',
    swatch: '#0ea5e9',
    from: '#0284c7',
    to: '#2563eb',
    soft: 'rgba(14, 165, 233, 0.12)',
    ring: 'rgba(14, 165, 233, 0.35)',
  },
  {
    id: 'rose',
    name: 'Rose',
    swatch: '#f43f5e',
    from: '#e11d48',
    to: '#db2777',
    soft: 'rgba(244, 63, 94, 0.12)',
    ring: 'rgba(244, 63, 94, 0.35)',
  },
];

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('pms_theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const [accent, setAccent] = useState(() => {
    const saved = localStorage.getItem('pms_accent');
    return ACCENT_PRESETS.some((p) => p.id === saved) ? saved : 'indigo';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('pms_theme', theme);
  }, [theme]);

  useEffect(() => {
    const preset = ACCENT_PRESETS.find((p) => p.id === accent) || ACCENT_PRESETS[0];
    const root = document.documentElement;
    root.style.setProperty('--accent-main', preset.swatch);
    root.style.setProperty('--accent-from', preset.from);
    root.style.setProperty('--accent-to', preset.to);
    root.style.setProperty('--accent-soft', preset.soft);
    root.style.setProperty('--accent-ring', preset.ring);
    localStorage.setItem('pms_accent', preset.id);
  }, [accent]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        toggleTheme,
        accent,
        setAccent,
        accentPreset: ACCENT_PRESETS.find((p) => p.id === accent) || ACCENT_PRESETS[0],
        accentPresets: ACCENT_PRESETS,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
};
