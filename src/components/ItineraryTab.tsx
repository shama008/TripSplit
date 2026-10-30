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
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Розклад подорожі по днях
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            План локацій, активностей та орієнтовні витрати на кожну подію
          </p>
        </div>
        <button
          onClick={onOpenAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Додати активність</span>
        </button>
      </div>

      {trip.itinerary.length === 0 ? (
        <div className="py-12 bg-white rounded-2xl border border-slate-200 text-center text-slate-400">
          <Clock className="w-12 h-12 mx-auto mb-2 opacity-40" />
          <p className="text-sm font-semibold">Маршрут порожній</p>
          <button
            onClick={onOpenAddModal}
            className="mt-3 text-xs font-bold text-indigo-600 hover:underline"
          >
            + Додати першу подію
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {days.map((dayNum) => {
            const items = trip.itinerary.filter((i) => i.dayNumber === dayNum);
            return (
              <div key={dayNum} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="bg-slate-50 px-5 py-3 border-b border-slate-200/80 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-black text-xs">
                      {dayNum}
                    </div>
                    <span className="font-extrabold text-slate-800 text-sm">
                      День {dayNum}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 font-medium">
                    {items.length} активності
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const isDone = item.status === 'visited';
                    return (
                      <div
                        key={item.id}
                        onClick={() => onToggleStatus(item.id)}
                        className={`p-4 sm:p-5 flex items-start justify-between gap-4 cursor-pointer transition hover:bg-slate-50/80 ${
                          isDone ? 'bg-slate-50/50' : ''
                        }`}
                      >
                        <div className="flex items-start gap-4 min-w-0 flex-1">
                          <button
                            className="mt-0.5 text-slate-300 hover:text-indigo-600 transition"
                            title={isDone ? 'Позначити як заплановано' : 'Позначити як відвідано'}
                          >
                            {isDone ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                            ) : (
                              <Circle className="w-5 h-5 text-slate-300 hover:text-slate-400" />
                            )}
                          </button>

                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              {item.time && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                                  <Clock className="w-3 h-3" />
                                  {item.time}
                                </span>
                              )}
                              <h4
                                className={`font-bold text-sm sm:text-base text-slate-900 ${
                                  isDone ? 'line-through text-slate-400' : ''
                                }`}
                              >
                                {item.title}
                              </h4>
                            </div>

                            {item.location && (
                              <p className="flex items-center gap-1 text-xs text-slate-500 mb-1.5 font-medium">
                                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                {item.location}
                              </p>
                            )}

                            {item.notes && (
                              <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-200/50 mt-2">
                                💡 {item.notes}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          {item.costEstimate && item.costEstimate > 0 ? (
                            <div className="text-right">
                              <span className="text-xs font-bold text-slate-800">
                                ~{item.costEstimate.toLocaleString('uk-UA')} ₴
                              </span>
                              <p className="text-[10px] text-slate-400">бюджет</p>
                            </div>
                          ) : null}

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteItem(item.id);
                            }}
                            className="text-slate-300 hover:text-rose-500 p-1 transition"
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
