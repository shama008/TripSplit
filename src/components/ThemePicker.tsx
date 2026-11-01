import { useState, useRef, useEffect } from 'react';
import { Sun, Moon, Palette, Check } from 'lucide-react';
import { Theme, AccentColor, ACCENT_CONFIGS } from '../hooks/useTheme';

interface ThemePickerProps {
  theme: Theme;
  onSetTheme: (next: Partial<Theme>) => void;
}

const ACCENT_ORDER: AccentColor[] = ['indigo', 'violet', 'rose', 'emerald', 'amber', 'sky'];

export function ThemePicker({ theme, onSetTheme }: ThemePickerProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const currentAccentColor = ACCENT_CONFIGS[theme.accent].color;

  return (
    <div ref={ref} className="relative">
      {/* Trigger Button */}
      <button
        onClick={() => setOpen((v) => !v)}
        title="Вибрати тему оформлення"
        className="flex items-center gap-1.5 px-2 py-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 transition"
      >
        {theme.mode === 'dark' ? (
          <Moon className="w-4 h-4 text-amber-400" />
        ) : (
          <Sun className="w-4 h-4 text-amber-500" />
        )}
        {/* Accent dot */}
        <span
          className="w-2.5 h-2.5 rounded-full ring-1 ring-white/30 dark:ring-zinc-700 shrink-0"
          style={{ backgroundColor: currentAccentColor }}
        />
        <Palette className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" />
      </button>

      {/* Dropdown Panel */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-64 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-700 shadow-xl z-50 overflow-hidden">
          {/* Mode Section */}
          <div className="p-3 border-b border-zinc-100 dark:border-zinc-800">
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-2 px-1">
              Режим
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => onSetTheme({ mode: 'light' })}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition border ${
                  theme.mode === 'light'
                    ? 'bg-zinc-900 text-white border-zinc-900'
                    : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-700'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                Світла
                {theme.mode === 'light' && <Check className="w-3 h-3 ml-auto" />}
              </button>
              <button
                onClick={() => onSetTheme({ mode: 'dark' })}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition border ${
                  theme.mode === 'dark'
                    ? 'bg-zinc-100 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-600'
                    : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-700'
                }`}
              >
                <Moon className="w-3.5 h-3.5 text-indigo-400" />
                Темна
                {theme.mode === 'dark' && <Check className="w-3 h-3 ml-auto" />}
              </button>
            </div>
          </div>

          {/* Accent Color Section */}
          <div className="p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-2 px-1">
              Акцентний колір
            </p>
            <div className="grid grid-cols-3 gap-2">
              {ACCENT_ORDER.map((accent) => {
                const cfg = ACCENT_CONFIGS[accent];
                const isActive = theme.accent === accent;
                return (
                  <button
                    key={accent}
                    onClick={() => onSetTheme({ accent })}
                    className={`flex flex-col items-center gap-1.5 py-2 px-2 rounded-xl transition border text-[10px] font-bold ${
                      isActive
                        ? 'border-zinc-400 dark:border-zinc-500 bg-zinc-50 dark:bg-zinc-800'
                        : 'border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-full ring-2 ring-offset-2 ring-offset-white dark:ring-offset-zinc-900 transition"
                      style={{
                        backgroundColor: cfg.color,
                        outline: isActive ? `2px solid ${cfg.color}` : '2px solid transparent',
                        outlineOffset: '2px',
                      }}
                    />
                    <span className="text-zinc-600 dark:text-zinc-400">{cfg.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
