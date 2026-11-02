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
  { keys: ['B'], description: 'Налаштувати бюджет та Burn-Rate', category: 'Дії' },
  { keys: ['C'], description: 'Налаштувати обмінні курси валют', category: 'Дії' },
  { keys: ['M'], description: 'Менеджер усіх поїздок («Мої подорожі»)', category: 'Дії' },
  { keys: ['T'], description: 'Створити нову подорож з нуля', category: 'Дії' },
  { keys: ['P'], description: 'Керувати списком друзів / учасників', category: 'Дії' },
  { keys: ['R'], description: 'Відкрити офіційний звіт подорожі', category: 'Дії' },
  { keys: ['D'], description: 'Експорт / імпорт даних (CSV, JSON-бекап)', category: 'Дії' },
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
      <div className="card-theme rounded-xl max-w-lg w-full shadow-sm border border-neutral-200 dark:border-neutral-800 overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Keyboard className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
            <div>
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-base">
                Гарячі клавіші (Shortcuts)
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Керуйте TripSplit зі швидкістю думки</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 p-1 rounded-lg transition"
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
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 block px-1">
                  {cat}
                </span>
                <div className="space-y-1.5">
                  {items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-neutral-50/70 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-700/60 text-xs"
                    >
                      <span className="font-medium text-neutral-700 dark:text-neutral-300">
                        {item.description}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {item.keys.map((k) => (
                          <kbd
                            key={k}
                            className="px-2 py-1 rounded-lg font-mono font-bold text-xs bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 border border-neutral-300 dark:border-neutral-600 shadow-xs"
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

          <div className="p-3 rounded-lg bg-accent-light text-accent text-xs font-semibold border border-accent/30 flex items-center gap-2">
            <Command className="w-4 h-4 shrink-0" />
            <span>Шорткати активні автоматично, коли ви не вводите текст у поля форми.</span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-neutral-50 dark:bg-neutral-800/60 border-t border-neutral-200/80 dark:border-neutral-800 flex items-center justify-between">
          <span className="text-[11px] text-neutral-400">
            Натисніть <kbd className="px-1.5 py-0.5 rounded bg-neutral-200 dark:bg-neutral-700 font-mono text-[10px]">Esc</kbd> щоб закрити
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold btn-accent"
          >
            Зрозуміло
          </button>
        </div>
      </div>
    </div>
  );
}
