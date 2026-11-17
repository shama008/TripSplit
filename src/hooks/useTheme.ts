import { useState, useEffect, useCallback } from 'react';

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
  gradient: string;
  gradientStart: string;
  gradientMid: string;
  gradientEnd: string;
}

export const ACCENT_CONFIGS: Record<AccentColor, AccentMeta> = {
  indigo: {
    label: 'Класична Індиго',
    shortLabel: 'Індиго',
    emoji: '🟣',
    color: '#6366f1',
    hoverColor: '#4f46e5',
    gradient: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #06b6d4 100%)',
    gradientStart: '#6366f1',
    gradientMid: '#8b5cf6',
    gradientEnd: '#06b6d4',
  },
  rose: {
    label: 'Троянда / Sunset',
    shortLabel: 'Троянда',
    emoji: '🌸',
    color: '#f43f5e',
    hoverColor: '#e11d48',
    gradient: 'linear-gradient(135deg, #f43f5e 0%, #fb7185 50%, #f59e0b 100%)',
    gradientStart: '#f43f5e',
    gradientMid: '#fb7185',
    gradientEnd: '#f59e0b',
  },
  emerald: {
    label: 'Карпатський ліс',
    shortLabel: 'Смарагд',
    emoji: '🌲',
    color: '#10b981',
    hoverColor: '#059669',
    gradient: 'linear-gradient(135deg, #059669 0%, #10b981 50%, #06b6d4 100%)',
    gradientStart: '#059669',
    gradientMid: '#10b981',
    gradientEnd: '#06b6d4',
  },
  violet: {
    label: 'Неон / Кіберпанк',
    shortLabel: 'Фіолет',
    emoji: '🔮',
    color: '#8b5cf6',
    hoverColor: '#7c3aed',
    gradient: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 50%, #f43f5e 100%)',
    gradientStart: '#8b5cf6',
    gradientMid: '#d946ef',
    gradientEnd: '#f43f5e',
  },
  sky: {
    label: 'Лазурний океан',
    shortLabel: 'Океан',
    emoji: '🌊',
    color: '#0284c7',
    hoverColor: '#0369a1',
    gradient: 'linear-gradient(135deg, #0284c7 0%, #38bdf8 50%, #14b8a6 100%)',
    gradientStart: '#0284c7',
    gradientMid: '#38bdf8',
    gradientEnd: '#14b8a6',
  },
  amber: {
    label: 'Теплий бурштин',
    shortLabel: 'Бурштин',
    emoji: '🍯',
    color: '#f59e0b',
    hoverColor: '#d97706',
    gradient: 'linear-gradient(135deg, #ea580c 0%, #f59e0b 50%, #eab308 100%)',
    gradientStart: '#ea580c',
    gradientMid: '#f59e0b',
    gradientEnd: '#eab308',
  },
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

  // 3. Direct CSS variables injection for instant reactivity
  const cfg = ACCENT_CONFIGS[theme.accent] || ACCENT_CONFIGS.indigo;
  root.style.setProperty('--accent', cfg.color);
  root.style.setProperty('--accent-hover', cfg.hoverColor);
  root.style.setProperty('--accent-light', `${cfg.color}1f`);
  root.style.setProperty('--accent-muted', `${cfg.color}38`);
  root.style.setProperty('--accent-border', `${cfg.color}59`);
  root.style.setProperty('--accent-glow', `${cfg.color}40`);

  // 4. Accent dynamic gradients (переливання)
  root.style.setProperty('--accent-gradient', cfg.gradient);
  root.style.setProperty('--accent-gradient-start', cfg.gradientStart);
  root.style.setProperty('--accent-gradient-mid', cfg.gradientMid);
  root.style.setProperty('--accent-gradient-end', cfg.gradientEnd);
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

  const setTheme = useCallback((next: Partial<Theme>) => {
    setThemeState((prev) => ({ ...prev, ...next }));
  }, []);

  const toggleMode = useCallback(() => {
    setThemeState((prev) => ({ ...prev, mode: prev.mode === 'light' ? 'dark' : 'light' }));
  }, []);

  return { theme, setTheme, toggleMode };
}
