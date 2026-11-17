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
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-neutral-700 dark:text-neutral-200 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 border border-neutral-200/80 dark:border-neutral-700 transition shadow-sm"
      >
        {theme.mode === 'dark' ? (
          <Moon className="w-3.5 h-3.5 text-amber-400" />
        ) : (
          <Sun className="w-3.5 h-3.5 text-amber-500" />
        )}
        <span
          className="w-2.5 h-2.5 rounded-full ring-2 ring-white/50 dark:ring-neutral-900 shadow-sm shrink-0"
          style={{ backgroundColor: activeAccent.color }}
        />
        <span className="hidden sm:inline text-xs font-medium">
          {activeAccent.shortLabel}
        </span>
        <ChevronDown className={`w-3 h-3 text-neutral-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Panel */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-lg z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="px-4 py-3 border-b border-neutral-100 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-800/40">
            <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
              Налаштування теми
            </span>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Оберіть режим освітлення та колір інтерфейсу
            </p>
          </div>

          {/* Mode Switcher */}
          <div className="p-3 border-b border-neutral-100 dark:border-neutral-800">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-2 px-1">
              Режим освітлення
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onSetTheme({ mode: 'light' })}
                className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition border ${
                  theme.mode === 'light'
                    ? 'bg-neutral-900 text-white border-neutral-900 shadow-sm'
                    : 'bg-neutral-50 dark:bg-neutral-800/60 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>Світла</span>
                {theme.mode === 'light' && <Check className="w-3.5 h-3.5 ml-auto text-white" />}
              </button>

              <button
                onClick={() => onSetTheme({ mode: 'dark' })}
                className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition border ${
                  theme.mode === 'dark'
                    ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 border-neutral-300 dark:border-neutral-600 shadow-sm'
                    : 'bg-neutral-50 dark:bg-neutral-800/60 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700'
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
            <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-2 px-1">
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
                    className={`flex items-center gap-2 p-2 rounded-lg transition border text-left ${
                      isActive
                        ? 'border-[var(--accent)] bg-neutral-50 dark:bg-neutral-800/80 shadow-sm'
                        : 'border-neutral-200/80 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full flex items-center justify-center text-[10px] text-white shrink-0 shadow-sm"
                      style={{ backgroundColor: cfg.color }}
                    >
                      {isActive && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                        {cfg.shortLabel}
                      </div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate">
                        {cfg.label.split('/')[0].trim()}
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
