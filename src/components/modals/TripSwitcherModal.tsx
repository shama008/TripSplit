import { useState } from 'react';
import { Trip } from '../../domain/types';
import { getCurrencySymbol } from '../../domain/currencyRates';
import { useToast } from '../../context/ToastContext';
import {
  X,
  Compass,
  Plus,
  Copy,
  Trash2,
  Check,
  Calendar,
  MapPin,
  Users,
  Search,
  Sparkles,
} from 'lucide-react';
import { calculateTotalTripSpending } from '../../domain/calculator/balanceEngine';

interface TripSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  trips: Trip[];
  activeTripId: string;
  onSwitchTrip: (tripId: string) => void;
  onCreateTrip: () => void;
  onDuplicateTrip: (tripId: string) => void;
  onDeleteTrip: (tripId: string) => void;
  onOpenTemplates: () => void;
  onResetDemo: () => void;
}

export function TripSwitcherModal({
  isOpen,
  onClose,
  trips,
  activeTripId,
  onSwitchTrip,
  onCreateTrip,
  onDuplicateTrip,
  onDeleteTrip,
  onOpenTemplates,
  onResetDemo,
}: TripSwitcherModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const { confirmAction, showToast } = useToast();

  if (!isOpen) return null;

  const filteredTrips = trips.filter((t) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const nameMatch = t.name.toLowerCase().includes(q);
    const destMatch = t.destination.toLowerCase().includes(q);
    const participantMatch = t.participants.some((p) => p.name.toLowerCase().includes(q));
    return nameMatch || destMatch || participantMatch;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Мої подорожі"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white dark:bg-neutral-900 rounded-xl max-w-2xl w-full shadow-lg border border-neutral-200 dark:border-neutral-800 overflow-hidden my-8 animate-fade-in-up">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
            <div>
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-base">
                Мої подорожі ({trips.length})
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Перемикайтеся між поїздками, дублюйте або створюйте нові
              </p>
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

        {/* Toolbar & Search */}
        <div className="p-4 sm:px-6 border-b border-neutral-100 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              placeholder="Пошук подорожі за назвою, містом чи друзями..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-medium text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-neutral-100"
            />
          </div>

          {/* Quick Create Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                onClose();
                onCreateTrip();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:bg-neutral-800 transition shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Нова подорож</span>
            </button>

            <button
              onClick={() => {
                onClose();
                onOpenTemplates();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition"
              title="Готові шаблони"
            >
              <Sparkles className="w-3.5 h-3.5 text-neutral-500" />
              <span className="hidden sm:inline">Шаблони</span>
            </button>
          </div>
        </div>

        {/* Trips List */}
        <div className="p-4 sm:p-6 space-y-3 max-h-[60vh] overflow-y-auto">
          {filteredTrips.length === 0 ? (
            <div className="py-12 text-center text-neutral-400 dark:text-neutral-500">
              <Compass className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p className="text-xs font-medium">Нічого не знайдено за вашим запитом</p>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="mt-2 text-xs font-semibold text-accent hover:underline"
                >
                  Очистити пошук
                </button>
              )}
            </div>
          ) : (
            filteredTrips.map((item) => {
              const isActive = item.id === activeTripId;
              const totalSpending = calculateTotalTripSpending(item.expenses);

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (!isActive) {
                      onSwitchTrip(item.id);
                      onClose();
                    }
                  }}
                  className={`p-4 rounded-xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer ${
                    isActive
                      ? 'border-neutral-900 dark:border-white bg-neutral-50/70 dark:bg-neutral-800/60 ring-1 ring-neutral-900/10 dark:ring-white/10'
                      : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-neutral-300 dark:hover:border-neutral-700'
                  }`}
                >
                  {/* Left: Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-sm sm:text-base text-neutral-900 dark:text-neutral-100 truncate">
                        {item.name}
                      </span>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 shrink-0">
                          <Check className="w-3 h-3" />
                          <span>Активна</span>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                      <span className="flex items-center gap-1 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-neutral-400" />
                        {item.destination}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 font-medium">
                        <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                        {item.startDate} — {item.endDate}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 font-medium">
                        <Users className="w-3.5 h-3.5 text-neutral-400" />
                        {item.participants.length} друзів
                      </span>
                    </div>

                    <div className="flex items-center gap-2 mt-2 text-[11px] text-neutral-400 font-mono-num">
                      <span>{item.expenses.length} чеків</span>
                      <span>•</span>
                      <span>{item.itinerary.length} точок маршруту</span>
                      <span>•</span>
                      <span>{item.packingList.length} речей</span>
                    </div>
                  </div>

                  {/* Right: Stats & Actions */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-100 dark:border-neutral-800 shrink-0">
                    <div className="text-left sm:text-right">
                      <div className="text-base font-bold font-mono-num text-neutral-900 dark:text-neutral-100">
                        {Math.round(totalSpending).toLocaleString('uk-UA')} {getCurrencySymbol(item.baseCurrency)}
                      </div>
                      <span className="text-[10px] text-neutral-400 uppercase font-semibold">Бюджет витрат</span>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => {
                            onSwitchTrip(item.id);
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:bg-neutral-800 transition"
                        >
                          Перейти
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onDuplicateTrip(item.id)}
                        className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition border border-neutral-200/80 dark:border-neutral-800"
                        title="Зробити копію подорожі"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        disabled={trips.length <= 1}
                        onClick={async () => {
                          const ok = await confirmAction({
                            title: 'Видалити подорож?',
                            message: `Подорож "${item.name}" та всі її витрати будуть видалені назавжди.`,
                            confirmLabel: 'Видалити',
                            destructive: true,
                          });
                          if (ok) {
                            onDeleteTrip(item.id);
                            showToast(`Подорож "${item.name}" видалено`, 'info');
                          }
                        }}
                        className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-30 disabled:hover:text-neutral-400 transition border border-neutral-200/80 dark:border-neutral-800"
                        title={trips.length <= 1 ? 'Неможливо видалити єдину поїздку' : 'Видалити подорож'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={async () => {
              const ok = await confirmAction({
                title: 'Скинути демо-дані?',
                message: 'Усі ваші збережені локальні подорожі буде замінено на стандартні демо-шаблони.',
                confirmLabel: 'Скинути',
                destructive: true,
              });
              if (ok) {
                onResetDemo();
                showToast('Демо-дані відновлено', 'info');
                onClose();
              }
            }}
            className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-300 font-medium hover:underline"
          >
            Скинути до стандартних демо-поїздок
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg font-semibold bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-300 transition"
          >
            Закрити
          </button>
        </div>
      </div>
    </div>
  );
}

