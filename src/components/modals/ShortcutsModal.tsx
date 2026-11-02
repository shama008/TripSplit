import { X, Keyboard, Command } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ShortcutItem {
  keys: string[];
  description: string;
  category: 'Дії' | 'Навігація' | 'Загальне';
}

const SHORTCUTS: ShortcutItem[] = [
  { keys: ['N'], description: 'Додати новий чек (витрату)', category: 'Дії' },
  { keys: ['T'], description: 'Створити нову подорож з нуля', category: 'Дії' },
  { keys: ['P'], description: 'Керувати списком друзів / учасників', category: 'Дії' },
  { keys: ['R'], description: 'Відкрити офіційний звіт подорожі', category: 'Дії' },
  { keys: ['K'], description: 'Відкрити Спільну касу', category: 'Дії' },
  { keys: ['1'], description: 'Перейти на «Головну»', category: 'Навігація' },
  { keys: ['2'], description: 'Перейти в «Огляд подорожі»', category: 'Навігація' },
  { keys: ['3'], description: 'Перейти в «Маршрут по днях»', category: 'Навігація' },
  { keys: ['4'], description: 'Перейти в «Що взяти (Чек-лист)»', category: 'Навігація' },
  { keys: ['5'], description: 'Перейти в «Витрати та діаграми»', category: 'Навігація' },
  { keys: ['6'], description: 'Перейти в «🏦 Спільна каса»', category: 'Навігація' },
  { keys: ['7'], description: 'Перейти в «Борги & Спліт»', category: 'Навігація' },
  { keys: ['8'], description: 'Перейти в «Готові напрямки»', category: 'Навігація' },
  { keys: ['?'], description: 'Відкрити це вікно гарячих клавіш', category: 'Загальне' },
  { keys: ['Esc'], description: 'Закрити будь-яке відкрите вікно', category: 'Загальне' },
];

export function ShortcutsModal({ isOpen, onClose }: ShortcutsModalProps) {
  if (!isOpen) return null;

  const categories = ['Дії', 'Навігація', 'Загальне'] as const;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="card-theme rounded-3xl max-w-lg w-full shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-zinc-950 dark:bg-zinc-800 text-white px-6 py-4 flex items-center justify-between border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white shadow-xs"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Keyboard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-base flex items-center gap-2">
                Гарячі клавіші (Shortcuts)
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-zinc-300">
                  Pro UX
                </span>
              </h3>
              <p className="text-xs text-zinc-400">Керуйте TripSplit зі швидкістю думки</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-white p-1 rounded-lg transition"
            title="Закрити (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {categories.map((cat) => {
            const items = SHORTCUTS.filter((s) => s.category === cat);
            return (
              <div key={cat} className="space-y-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block px-1">
                  {cat}
                </span>
                <div className="space-y-1.5">
                  {items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-50/70 dark:bg-zinc-800/40 border border-zinc-200/60 dark:border-zinc-700/60 text-xs"
                    >
                      <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                        {item.description}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {item.keys.map((k) => (
                          <kbd
                            key={k}
                            className="px-2 py-1 rounded-lg font-mono font-black text-xs bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-600 shadow-xs"
                          >
                            {k}
                          </kbd>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          <div className="p-3 rounded-xl bg-accent-light text-accent text-xs font-semibold border border-accent/30 flex items-center gap-2">
            <Command className="w-4 h-4 shrink-0" />
            <span>Шорткати активні автоматично, коли ви не вводите текст у поля форми.</span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-zinc-50 dark:bg-zinc-800/60 border-t border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between">
          <span className="text-[11px] text-zinc-400">
            Натисніть <kbd className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-700 font-mono text-[10px]">Esc</kbd> щоб закрити
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl text-xs font-bold btn-accent"
          >
            Зрозуміло
          </button>
        </div>
      </div>
    </div>
  );
}

