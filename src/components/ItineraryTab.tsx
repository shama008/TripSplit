import { useState } from 'react';
import { Trip } from '../domain/types';
import { getCurrencySymbol } from '../domain/currencyRates';
import {
  buildGoogleMapsDirectionsUrl,
  exportItineraryToIcs,
  optimizeDayRoute,
} from '../domain/itineraryTools';
import { downloadFile, sanitizeFilename } from '../domain/dataPortability';
import { GuideTabId } from '../domain/helpGuideData';
import { FeatureHintBanner } from './common/FeatureHintBanner';
import { useToast } from '../context/ToastContext';
import {
  Clock,
  MapPin,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Map,
  List,
  Layout,
  Navigation,
  Route,
  CalendarPlus,
} from 'lucide-react';
import { ItineraryMap } from './ItineraryMap';

interface ItineraryTabProps {
  trip: Trip;
  onToggleStatus: (itemId: string) => void;
  onOpenAddModal: () => void;
  onDeleteItem: (itemId: string) => void;
  onReorderDay?: (dayNumber: number, orderedDayItemIds: string[]) => void;
  onOpenGuide?: (sectionId: GuideTabId) => void;
}

export function ItineraryTab({
  trip,
  onToggleStatus,
  onOpenAddModal,
  onDeleteItem,
  onReorderDay,
  onOpenGuide,
}: ItineraryTabProps) {
  const [viewMode, setViewMode] = useState<'both' | 'map' | 'list'>('both');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const { showToast } = useToast();

  const handleExportIcs = () => {
    if (trip.itinerary.length === 0) {
      showToast('Додайте хоча б одну активність перед експортом у календар', 'warning');
      return;
    }
    const ics = exportItineraryToIcs(trip);
    downloadFile(ics, `${sanitizeFilename(trip.name)}_schedule.ics`, 'text/calendar;charset=utf-8');
    showToast('Файл .ics для Google / Apple Calendar збережено', 'success');
  };

  const handleOptimizeDay = (dayNumber: number) => {
    if (!onReorderDay) return;
    const res = optimizeDayRoute(trip.itinerary, dayNumber, trip.destination);
    if (!res.changedOrder) {
      showToast(`День ${dayNumber}: маршрут вже оптимальний за відстанню`, 'info');
      return;
    }
    onReorderDay(
      dayNumber,
      res.optimizedItems.map((i) => i.id)
    );
    showToast(
      res.savedKm > 0
        ? `День ${dayNumber} оптимізовано! Економія: ~${res.savedKm} км`
        : `Порядок точок на День ${dayNumber} покращено`,
      'success'
    );
  };

  // Group by dayNumber
  const days = Array.from(new Set(trip.itinerary.map((i) => i.dayNumber))).sort((a, b) => a - b);
  const visitedCount = trip.itinerary.filter((i) => i.status === 'visited').length;

  return (
    <div className="space-y-6">
      <FeatureHintBanner tabId="itinerary" onOpenGuide={onOpenGuide} />

      {/* Header with Title and Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
              Розклад та мапа маршруту
            </h2>
            {trip.itinerary.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs font-mono-num font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border border-neutral-200/80 dark:border-neutral-700">
                {visitedCount}/{trip.itinerary.length} відвідано
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
            Інтерактивна навігація локацій на мапі, розклад по днях та орієнтовні витрати
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* View mode switcher */}
          {trip.itinerary.length > 0 && (
            <div className="inline-flex items-center bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl border border-neutral-200/80 dark:border-neutral-700 text-xs font-bold">
              <button
                type="button"
                onClick={() => setViewMode('both')}
                className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1 ${
                  viewMode === 'both'
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-sm'
                    : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                }`}
              >
                <Layout className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Усе</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1 ${
                  viewMode === 'map'
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-sm'
                    : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                }`}
              >
                <Map className="w-3.5 h-3.5 text-accent" />
                <span>Мапа</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1 ${
                  viewMode === 'list'
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-sm'
                    : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Список</span>
              </button>
            </div>
          )}

          {trip.itinerary.length > 0 && (
            <button
              type="button"
              onClick={handleExportIcs}
              title="Експортувати весь розклад у Google або Apple Календар (.ics)"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition shrink-0"
            >
              <CalendarPlus className="w-3.5 h-3.5 text-accent" />
              <span className="hidden md:inline">У Календар (.ics)</span>
            </button>
          )}

          <button
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-neutral-900 dark:bg-neutral-100 hover:bg-neutral-800 dark:hover:bg-neutral-200 text-white dark:text-neutral-900 transition shadow-sm shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Додати активність</span>
          </button>
        </div>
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
        <div className="space-y-6">
          {/* Interactive Map */}
          {(viewMode === 'both' || viewMode === 'map') && (
            <div className="animate-fade-in-up">
              <ItineraryMap
                trip={trip}
                selectedItemId={selectedItemId}
                onSelectItem={setSelectedItemId}
                onToggleStatus={onToggleStatus}
              />
            </div>
          )}

          {/* Timeline List of Days */}
          {(viewMode === 'both' || viewMode === 'list') && (
            <div className="space-y-5 animate-fade-in-up">
              {days.map((dayNum) => {
                const items = trip.itinerary.filter((i) => i.dayNumber === dayNum);
                const gmapsUrl = buildGoogleMapsDirectionsUrl(items, trip.destination);
                return (
                  <div key={dayNum} className="card-theme rounded-xl border border-neutral-200/80 dark:border-neutral-800 shadow-sm overflow-hidden">
                    <div className="bg-neutral-50 dark:bg-neutral-800/60 px-5 py-3 border-b border-neutral-200 dark:border-neutral-700/80 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-md bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 flex items-center justify-center font-bold text-xs">
                          {dayNum}
                        </div>
                        <span className="font-semibold text-neutral-800 dark:text-neutral-200 text-sm">
                          День {dayNum}
                        </span>
                        <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                          • {items.length} акт.
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {onReorderDay && items.length >= 3 && (
                          <button
                            type="button"
                            onClick={() => handleOptimizeDay(dayNum)}
                            title="Впорядкувати зупинки цього дня за найкоротшою відстанню"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:border-neutral-300 transition"
                          >
                            <Route className="w-3 h-3 text-accent" />
                            <span>Оптимізувати порядок</span>
                          </button>
                        )}

                        {gmapsUrl && (
                          <a
                            href={gmapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-sky-600 dark:text-sky-400 hover:border-sky-300 transition"
                            title="Відкрити послідовність точок у Google Maps"
                          >
                            <Navigation className="w-3 h-3" />
                            <span>Google Maps</span>
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                      {items.map((item) => {
                        const isDone = item.status === 'visited';
                        const isSelected = selectedItemId === item.id;
                        return (
                          <div
                            key={item.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => {
                              setSelectedItemId(isSelected ? null : item.id);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedItemId(isSelected ? null : item.id);
                              }
                            }}
                            className={`p-4 sm:p-5 flex items-start justify-between gap-4 cursor-pointer transition hover:bg-neutral-50/80 dark:hover:bg-neutral-800/40 ${
                              isSelected
                                ? 'bg-indigo-50/60 dark:bg-indigo-950/20 border-l-4 border-l-accent'
                                : isDone
                                ? 'bg-neutral-50/50 dark:bg-neutral-800/20'
                                : ''
                            }`}
                          >
                            <div className="flex items-start gap-3.5 min-w-0 flex-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleStatus(item.id);
                                }}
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
                                    ~{item.costEstimate.toLocaleString('uk-UA')} {getCurrencySymbol(trip.baseCurrency)}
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
      )}
    </div>
  );
}
