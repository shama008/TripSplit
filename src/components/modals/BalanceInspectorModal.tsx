import { useMemo } from 'react';
import { Trip } from '../../domain/types';
import { buildParticipantLedger } from '../../domain/calculator/ledgerInspector';
import { getCurrencySymbol } from '../../domain/currencyRates';
import { X, Receipt, ArrowUpRight, ArrowDownLeft, Scale } from 'lucide-react';

interface BalanceInspectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip;
  participantId: string | null;
}

export function BalanceInspectorModal({
  isOpen,
  onClose,
  trip,
  participantId,
}: BalanceInspectorModalProps) {
  const participant = trip.participants.find((p) => p.id === participantId) || null;

  const ledger = useMemo(() => {
    if (!participant) return null;
    return buildParticipantLedger(trip, participant.id);
  }, [trip, participant]);

  if (!isOpen || !participant || !ledger) return null;

  const baseSymbol = getCurrencySymbol(trip.baseCurrency);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label={`Аудит балансу: ${participant.name}`}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white dark:bg-neutral-900 rounded-2xl max-w-xl w-full shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden my-8 flex flex-col max-h-[86vh] animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-full text-white text-sm font-bold flex items-center justify-center shrink-0 shadow-sm"
              style={{ backgroundColor: participant.avatarColor }}
            >
              {participant.name[0]}
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-neutral-900 dark:text-neutral-100 text-base truncate">
                Аудит балансу: {participant.name}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Прозорий розбір: звідки взялася підсумкова сума
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 p-1 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formula Summary Bar */}
        <div className="grid grid-cols-3 gap-2.5 p-4 sm:px-6 bg-neutral-50 dark:bg-neutral-950/40 border-b border-neutral-200 dark:border-neutral-800 shrink-0">
          <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 flex items-center gap-1">
              <ArrowUpRight className="w-3 h-3 text-emerald-500" />
              <span>Сплатив (+)</span>
            </div>
            <div className="text-sm sm:text-base font-bold font-mono-num text-neutral-900 dark:text-neutral-100 mt-0.5">
              {ledger.totalPaid.toLocaleString('uk-UA')} {baseSymbol}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 flex items-center gap-1">
              <ArrowDownLeft className="w-3 h-3 text-rose-500" />
              <span>Частка (-)</span>
            </div>
            <div className="text-sm sm:text-base font-bold font-mono-num text-neutral-900 dark:text-neutral-100 mt-0.5">
              {ledger.totalOwed.toLocaleString('uk-UA')} {baseSymbol}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 flex items-center gap-1">
              <Scale className="w-3 h-3 text-accent" />
              <span>Баланс</span>
            </div>
            <div
              className={`text-sm sm:text-base font-bold font-mono-num mt-0.5 ${
                ledger.netBalance > 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : ledger.netBalance < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-neutral-500'
              }`}
            >
              {ledger.netBalance > 0 ? `+${ledger.netBalance.toFixed(2)}` : ledger.netBalance.toFixed(2)}{' '}
              {baseSymbol}
            </div>
          </div>
        </div>

        {/* Chronological Ledger Entries */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-2.5">
          {ledger.entries.length === 0 ? (
            <div className="py-10 text-center text-neutral-400 text-xs">
              У {participant.name} ще немає чеків або переказів у цій поїздці.
            </div>
          ) : (
            ledger.entries.map((entry) => {
              const isPos = entry.netDelta > 0.01;
              const isNeg = entry.netDelta < -0.01;
              return (
                <div
                  key={`${entry.kind}-${entry.id}`}
                  className="p-3.5 rounded-xl border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-800/30 flex items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 flex items-center justify-center shrink-0 mt-0.5">
                      <Receipt className="w-3.5 h-3.5 text-neutral-500" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                        {entry.title}
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono-num mt-0.5 flex flex-wrap gap-x-2">
                        <span>{entry.date}</span>
                        {entry.paidInBase > 0 && (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            Сплатив: +{entry.paidInBase.toFixed(2)} {baseSymbol}
                          </span>
                        )}
                        {entry.shareInBase > 0 && (
                          <span className="text-neutral-600 dark:text-neutral-300">
                            Частка: -{entry.shareInBase.toFixed(2)} {baseSymbol}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`text-xs sm:text-sm font-bold font-mono-num ${
                        isPos
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : isNeg
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-neutral-400'
                      }`}
                    >
                      {isPos ? `+${entry.netDelta.toFixed(2)}` : entry.netDelta.toFixed(2)} {baseSymbol}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400 shrink-0">
          <span>* Витрати, оплачені зі спільної каси, не створюють особистих боргів.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg font-semibold bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs"
          >
            Закрити
          </button>
        </div>
      </div>
    </div>
  );
}
