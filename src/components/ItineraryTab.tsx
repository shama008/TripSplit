import { Trip } from '../domain/types';
import { Clock, MapPin, CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';

interface ItineraryTabProps {
  trip: Trip;
  onToggleStatus: (itemId: string) => void;
  onOpenAddModal: () => void;
  onDeleteItem: (itemId: string) => void;
}

export function ItineraryTab({
  trip,
  onToggleStatus,
  onOpenAddModal,
  onDeleteItem,
}: ItineraryTabProps) {
  // Group by dayNumber
  const days = Array.from(new Set(trip.itinerary.map((i) => i.dayNumber))).sort();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
            Розклад подорожі по днях
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
            План локацій, активностей та орієнтовні витрати на кожну подію
          </p>
        </div>
        <button
          onClick={onOpenAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-neutral-900 dark:bg-neutral-100 hover:bg-neutral-800 dark:hover:bg-neutral-200 text-white dark:text-neutral-900 transition shadow-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Додати активність</span>
        </button>
      </div>

      {trip.itinerary.length === 0 ? (
        <div className="py-12 card-theme rounded-xl border border-neutral-200/80 dark:border-neutral-800 text-center text-neutral-400 dark:text-neutral-500">
          <Clock className="w-12 h-12 mx-auto mb-2 opacity-40" />
          <p className="text-sm font-semibold">Маршрут порожній</p>
          <button
            onClick={onOpenAddModal}
            className="mt-3 text-xs font-semibold text-accent hover:underline"
          >
            + Додати першу подію
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {days.map((dayNum) => {
            const items = trip.itinerary.filter((i) => i.dayNumber === dayNum);
            return (
              <div key={dayNum} className="card-theme rounded-xl border border-neutral-200/80 dark:border-neutral-800 shadow-xs overflow-hidden">
                <div className="bg-neutral-50 dark:bg-neutral-800/60 px-5 py-3 border-b border-neutral-200 dark:border-neutral-700/80 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 flex items-center justify-center font-bold text-xs">
                      {dayNum}
                    </div>
                    <span className="font-semibold text-neutral-800 dark:text-neutral-200 text-sm">
                      День {dayNum}
                    </span>
                  </div>
                  <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                    {items.length} активності
                  </span>
                </div>

                <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {items.map((item) => {
                    const isDone = item.status === 'visited';
                    return (
                      <div
                        key={item.id}
                        onClick={() => onToggleStatus(item.id)}
                        className={`p-4 sm:p-5 flex items-start justify-between gap-4 cursor-pointer transition hover:bg-neutral-50/80 dark:hover:bg-neutral-800/40 ${
                          isDone ? 'bg-neutral-50/50 dark:bg-neutral-800/20' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3.5 min-w-0 flex-1">
                          <button
                            className="mt-0.5 transition-transform"
                            title={isDone ? 'Позначити як заплановано' : 'Позначити як відвідано'}
                          >
                            {isDone ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                            ) : (
                              <Circle className="w-5 h-5 text-neutral-300 dark:text-neutral-600 hover:text-neutral-400" />
                            )}
                          </button>

                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              {item.time && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded-md border border-neutral-200 dark:border-neutral-700">
                                  <Clock className="w-3 h-3 text-neutral-400" />
                                  <span className="font-mono-num">{item.time}</span>
                                </span>
                              )}
                              <h4
                                className={`font-semibold text-sm sm:text-base ${
                                  isDone
                                    ? 'line-through text-neutral-400 dark:text-neutral-600'
                                    : 'text-neutral-900 dark:text-neutral-100'
                                }`}
                              >
                                {item.title}
                              </h4>
                            </div>

                            {item.location && (
                              <p className="flex items-center gap-1 text-xs text-neutral-500 dark:text-neutral-400 mb-1.5 font-medium">
                                <MapPin className="w-3.5 h-3.5 text-neutral-400 dark:text-neutral-500" />
                                {item.location}
                              </p>
                            )}

                            {item.notes && (
                              <p className="text-xs text-neutral-600 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-800/80 p-2.5 rounded-lg border border-neutral-200/60 dark:border-neutral-700/60 mt-2">
                                {item.notes}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          {item.costEstimate && item.costEstimate > 0 ? (
                            <div className="text-right">
                              <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 font-mono-num">
                                ~{item.costEstimate.toLocaleString('uk-UA')} ₴
                              </span>
                              <p className="text-[10px] text-neutral-400 dark:text-neutral-500">бюджет</p>
                            </div>
                          ) : null}

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteItem(item.id);
                            }}
                            className="text-neutral-300 dark:text-neutral-600 hover:text-rose-500 p-1 transition"
                            title="Видалити"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
