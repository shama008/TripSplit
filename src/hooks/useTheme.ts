import { useState, useEffect } from 'react';

export type ThemeMode = 'light' | 'dark';
export type AccentColor = 'indigo' | 'rose' | 'violet' | 'emerald' | 'amber' | 'sky';

export interface Theme {
  mode: ThemeMode;
  accent: AccentColor;
}

const ACCENT_CONFIGS: Record<AccentColor, { label: string; color: string; cssVars: Record<string, string> }> = {
  indigo: {
    label: 'Indigo',
    color: '#6366f1',
    cssVars: {
      '--accent-50': '238 242 255',
      '--accent-100': '224 231 255',
      '--accent-200': '199 210 254',
      '--accent-400': '129 140 248',
      '--accent-500': '99 102 241',
      '--accent-600': '79 70 229',
      '--accent-700': '67 56 202',
      '--accent-950': '30 27 75',
    },
  },
  rose: {
    label: 'Rose',
    color: '#f43f5e',
    cssVars: {
      '--accent-50': '255 241 242',
      '--accent-100': '255 228 230',
      '--accent-200': '254 205 211',
      '--accent-400': '251 113 133',
      '--accent-500': '244 63 94',
      '--accent-600': '225 29 72',
      '--accent-700': '190 18 60',
      '--accent-950': '76 5 25',
    },
  },
  violet: {
    label: 'Violet',
    color: '#7c3aed',
    cssVars: {
      '--accent-50': '245 243 255',
      '--accent-100': '237 233 254',
      '--accent-200': '221 214 254',
      '--accent-400': '167 139 250',
      '--accent-500': '139 92 246',
      '--accent-600': '124 58 237',
      '--accent-700': '109 40 217',
      '--accent-950': '46 16 101',
    },
  },
  emerald: {
    label: 'Emerald',
    color: '#059669',
    cssVars: {
      '--accent-50': '236 253 245',
      '--accent-100': '209 250 229',
      '--accent-200': '167 243 208',
      '--accent-400': '52 211 153',
      '--accent-500': '16 185 129',
      '--accent-600': '5 150 105',
      '--accent-700': '4 120 87',
      '--accent-950': '2 44 34',
    },
  },
  amber: {
    label: 'Amber',
    color: '#d97706',
    cssVars: {
      '--accent-50': '255 251 235',
      '--accent-100': '254 243 199',
      '--accent-200': '253 230 138',
      '--accent-400': '251 191 36',
      '--accent-500': '245 158 11',
      '--accent-600': '217 119 6',
      '--accent-700': '180 83 9',
      '--accent-950': '69 26 3',
    },
  },
  sky: {
    label: 'Sky',
    color: '#0284c7',
    cssVars: {
      '--accent-50': '240 249 255',
      '--accent-100': '224 242 254',
      '--accent-200': '186 230 253',
      '--accent-400': '56 189 248',
      '--accent-500': '14 165 233',
      '--accent-600': '2 132 199',
      '--accent-700': '3 105 161',
      '--accent-950': '8 47 73',
    },
  },
};

export { ACCENT_CONFIGS };

const DEFAULT_THEME: Theme = { mode: 'light', accent: 'indigo' };

function loadTheme(): Theme {
  try {
    const raw = localStorage.getItem('tripsplit_theme_v2');
    if (raw) {
      const parsed = JSON.parse(raw) as Theme;
      if (
        (parsed.mode === 'light' || parsed.mode === 'dark') &&
        Object.keys(ACCENT_CONFIGS).includes(parsed.accent)
      ) {
        return parsed;
      }
    }
    // legacy migration
    const legacy = localStorage.getItem('tripsplit_theme');
    if (legacy === 'dark') return { mode: 'dark', accent: 'indigo' };
    // system preference
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return { mode: 'dark', accent: 'indigo' };
    }
  } catch {
    // ignore
  }
  return DEFAULT_THEME;
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  // Apply dark/light mode class
  if (theme.mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  // Apply accent CSS variables
  const cfg = ACCENT_CONFIGS[theme.accent];
  Object.entries(cfg.cssVars).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });
  // Store accent attribute for potential CSS use
  root.setAttribute('data-accent', theme.accent);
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
