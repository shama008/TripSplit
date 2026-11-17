import { Trip } from '../../domain/types';
import {
  X,
  Compass,
  Calendar,
  Users,
  Receipt,
  MapPin,
  Check,
  ArrowRight,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import { CURRENCY_METAS } from '../../domain/currencyRates';

interface ImportSharedTripModalProps {
  isOpen: boolean;
  trip: Trip | null;
  onConfirm: (trip: Trip) => void;
  onCancel: () => void;
}

export function ImportSharedTripModal({
  isOpen,
  trip,
  onConfirm,
  onCancel,
}: ImportSharedTripModalProps) {
  if (!isOpen || !trip) return null;

  const symbol = CURRENCY_METAS[trip.baseCurrency]?.symbol || trip.baseCurrency;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Імпорт спільної подорожі"
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      <div className="card-theme rounded-2xl max-w-lg w-full shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden my-8 text-neutral-900 dark:text-neutral-100 animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-accent-light text-accent flex items-center justify-center shadow-sm">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-semibold text-accent uppercase tracking-wider block">
                Спільне запрошення
              </span>
              <h3 className="font-bold text-neutral-900 dark:text-neutral-100 text-base leading-tight">
                Долучитися до подорожі
              </h3>
            </div>
          </div>
          <button
            onClick={onCancel}
            className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 p-1 rounded-lg transition"
            title="Закрити (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4">
          <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Вас запросили до спільної подорожі в TripSplit. Додайте її у свій робочий простір, щоб переглядати розклад, чеки та брати участь у спліті:
          </p>

          {/* Trip Summary Card */}
          <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 space-y-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400 mb-0.5">
                <MapPin className="w-3.5 h-3.5 text-accent" />
                <span className="font-medium">{trip.destination}</span>
                <span className="text-neutral-400">•</span>
                <span className="font-semibold text-neutral-800 dark:text-neutral-200 font-mono-num">
                  {trip.baseCurrency} ({symbol})
                </span>
              </div>
              <h4 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-neutral-100 leading-snug">
                {trip.name}
              </h4>
              {trip.description && (
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 line-clamp-2 leading-relaxed">
                  {trip.description}
                </p>
              )}
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-neutral-200/60 dark:border-neutral-700/60">
              <div className="flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200/60 dark:border-neutral-700/60">
                <Users className="w-4 h-4 text-indigo-500 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] text-neutral-400 block">Учасники</span>
                  <span className="text-xs font-semibold font-mono-num">
                    {trip.participants.length} друзів
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200/60 dark:border-neutral-700/60">
                <Receipt className="w-4 h-4 text-emerald-500 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] text-neutral-400 block">Чеки</span>
                  <span className="text-xs font-semibold font-mono-num">
                    {trip.expenses.length} записів
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200/60 dark:border-neutral-700/60 col-span-2 sm:col-span-1">
                <Calendar className="w-4 h-4 text-sky-500 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] text-neutral-400 block">Маршрут</span>
                  <span className="text-xs font-semibold font-mono-num">
                    {trip.itinerary.length} локацій
                  </span>
                </div>
              </div>

              {trip.vaultItems && trip.vaultItems.length > 0 && (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200/60 dark:border-neutral-700/60 col-span-2 sm:col-span-1">
                  <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] text-neutral-400 block">Сейф</span>
                    <span className="text-xs font-semibold font-mono-num">
                      {trip.vaultItems.length} записів
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Participants list chip preview */}
            <div className="pt-1">
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 font-medium block mb-1.5">
                Хто в компанії:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {trip.participants.map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 text-xs text-neutral-700 dark:text-neutral-300"
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: p.avatarColor }}
                    />
                    <span>{p.name}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Подорож зберігатиметься локально у вашому браузері.</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-neutral-50 dark:bg-neutral-800/40 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
          >
            Скасувати
          </button>
          <button
            type="button"
            onClick={() => onConfirm(trip)}
            className="px-5 py-2.5 rounded-xl text-xs font-semibold btn-accent transition flex items-center gap-1.5 shadow-sm"
          >
            <Check className="w-4 h-4" />
            <span>Прийняти та відкрити поїздку</span>
            <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

