import { useState, useEffect } from 'react';

export type ThemeMode = 'light' | 'dark';
export type AccentColor = 'indigo' | 'rose' | 'violet' | 'emerald' | 'amber' | 'sky';

export interface Theme {
  mode: ThemeMode;
  accent: AccentColor;
}

export interface AccentMeta {
  label: string;
  shortLabel: string;
  emoji: string;
  color: string;
  hoverColor: string;
}

export const ACCENT_CONFIGS: Record<AccentColor, AccentMeta> = {
  indigo:  { label: 'Класична Індиго',  shortLabel: 'Індиго',   emoji: '🟣', color: '#6366f1', hoverColor: '#4f46e5' },
  rose:    { label: 'Троянда / Sunset', shortLabel: 'Троянда',  emoji: '🌸', color: '#f43f5e', hoverColor: '#e11d48' },
  emerald: { label: 'Карпатський ліс',  shortLabel: 'Смарагд',  emoji: '🌲', color: '#10b981', hoverColor: '#059669' },
  violet:  { label: 'Неон / Кіберпанк', shortLabel: 'Фіолет',   emoji: '🔮', color: '#8b5cf6', hoverColor: '#7c3aed' },
  sky:     { label: 'Лазурний океан',   shortLabel: 'Океан',    emoji: '🌊', color: '#0284c7', hoverColor: '#0369a1' },
  amber:   { label: 'Теплий бурштин',   shortLabel: 'Бурштин',  emoji: '🍯', color: '#f59e0b', hoverColor: '#d97706' },
};

const ACCENT_KEYS = Object.keys(ACCENT_CONFIGS) as AccentColor[];

function loadTheme(): Theme {
  try {
    const raw = localStorage.getItem('tripsplit_theme_v2');
    if (raw) {
      const parsed = JSON.parse(raw) as Theme;
      if (
        (parsed.mode === 'light' || parsed.mode === 'dark') &&
        ACCENT_KEYS.includes(parsed.accent)
      ) {
        return parsed;
      }
    }
    // Fallback: system preference
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return { mode: 'dark', accent: 'indigo' };
    }
  } catch {
    // ignore
  }
  return { mode: 'light', accent: 'indigo' };
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;

  // 1. Dark/light mode class
  root.classList.toggle('dark', theme.mode === 'dark');

  // 2. Data attribute for CSS selectors
  root.setAttribute('data-accent', theme.accent);

  // 3. Direct CSS variables injection for instant reactivity across all CSS engines
  const cfg = ACCENT_CONFIGS[theme.accent];
  if (cfg) {
    root.style.setProperty('--accent', cfg.color);
    root.style.setProperty('--accent-hover', cfg.hoverColor);
    root.style.setProperty('--accent-light', `${cfg.color}1f`);
    root.style.setProperty('--accent-muted', `${cfg.color}38`);
    root.style.setProperty('--accent-border', `${cfg.color}59`);
    root.style.setProperty('--accent-glow', `${cfg.color}40`);
  }
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(loadTheme);

  useEffect(() => {
    applyTheme(theme);
    try {
      localStorage.setItem('tripsplit_theme_v2', JSON.stringify(theme));
    } catch {
      // ignore
    }
  }, [theme]);

  const setTheme = (next: Partial<Theme>) => {
    setThemeState((prev) => ({ ...prev, ...next }));
  };

  const toggleMode = () => {
    setThemeState((prev) => ({ ...prev, mode: prev.mode === 'light' ? 'dark' : 'light' }));
  };

  return { theme, setTheme, toggleMode };
}
