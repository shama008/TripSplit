import { useState, useRef, useEffect } from 'react';
import { Sun, Moon, Check, ChevronDown } from 'lucide-react';
import { Theme, AccentColor, ACCENT_CONFIGS } from '../hooks/useTheme';

interface ThemePickerProps {
  theme: Theme;
  onSetTheme: (next: Partial<Theme>) => void;
}

const ACCENT_ORDER: AccentColor[] = ['indigo', 'emerald', 'rose', 'violet', 'sky', 'amber'];

export function ThemePicker({ theme, onSetTheme }: ThemePickerProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const activeAccent = ACCENT_CONFIGS[theme.accent] || ACCENT_CONFIGS.indigo;

  return (
    <div ref={ref} className="relative">
      {/* Trigger Button */}
      <button
        onClick={() => setOpen((v) => !v)}
        title="Змінити тему або колір"
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-zinc-200/80 dark:border-zinc-700 transition shadow-xs"
      >
        {theme.mode === 'dark' ? (
          <Moon className="w-3.5 h-3.5 text-amber-400" />
        ) : (
          <Sun className="w-3.5 h-3.5 text-amber-500" />
        )}
        <span
          className="w-3 h-3 rounded-full ring-2 ring-white/50 dark:ring-zinc-900 shadow-xs shrink-0"
          style={{ backgroundColor: activeAccent.color }}
        />
        <span className="hidden sm:inline text-xs font-semibold">
          {activeAccent.shortLabel}
        </span>
        <ChevronDown className={`w-3 h-3 text-zinc-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Panel */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="px-4 py-3 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/40">
            <span className="text-xs font-black text-zinc-900 dark:text-zinc-100">
              Налаштування теми
            </span>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Оберіть режим освітлення та колір інтерфейсу
            </p>
          </div>

          {/* Mode Switcher */}
          <div className="p-3 border-b border-zinc-100 dark:border-zinc-800">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-2 px-1">
              Режим освітлення
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onSetTheme({ mode: 'light' })}
                className={`flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition border ${
                  theme.mode === 'light'
                    ? 'bg-zinc-900 text-white border-zinc-900 shadow-xs'
                    : 'bg-zinc-50 dark:bg-zinc-800/60 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-700'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>Світла</span>
                {theme.mode === 'light' && <Check className="w-3.5 h-3.5 ml-auto text-white" />}
              </button>

              <button
                onClick={() => onSetTheme({ mode: 'dark' })}
                className={`flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition border ${
                  theme.mode === 'dark'
                    ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-600 shadow-xs'
                    : 'bg-zinc-50 dark:bg-zinc-800/60 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-700'
                }`}
              >
                <Moon className="w-3.5 h-3.5 text-indigo-400" />
                <span>Темна</span>
                {theme.mode === 'dark' && <Check className="w-3.5 h-3.5 ml-auto text-amber-400" />}
              </button>
            </div>
          </div>

          {/* Color Palette Presets */}
          <div className="p-3">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-2 px-1">
              Колір оформлення
            </div>
            <div className="grid grid-cols-2 gap-2">
              {ACCENT_ORDER.map((accent) => {
                const cfg = ACCENT_CONFIGS[accent];
                const isActive = theme.accent === accent;

                return (
                  <button
                    key={accent}
                    onClick={() => onSetTheme({ accent })}
                    className={`flex items-center gap-2 p-2 rounded-xl transition border text-left ${
                      isActive
                        ? 'border-[var(--accent)] bg-zinc-50 dark:bg-zinc-800/80 shadow-xs'
                        : 'border-zinc-200/80 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] text-white shrink-0 shadow-xs"
                      style={{ backgroundColor: cfg.color }}
                    >
                      {isActive && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                        {cfg.shortLabel}
                      </div>
                      <div className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                        {cfg.emoji} {cfg.label.split('/')[0].trim()}
                      </div>
                    </div>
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
