import { useState } from 'react';
import { Trip, ParticipantSummary, SimplifiedDebt } from '../../domain/types';
import { getCurrencySymbol } from '../../domain/currencyRates';
import { copyToClipboard } from '../../lib/clipboard';
import { useToast } from '../../context/ToastContext';
import { X, Printer, Copy, Check, FileText } from 'lucide-react';

interface ExportReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip;
  balances: Record<string, ParticipantSummary>;
  simplifiedDebts: SimplifiedDebt[];
  totalSpending: number;
}

export function ExportReportModal({
  isOpen,
  onClose,
  trip,
  balances,
  simplifiedDebts,
  totalSpending,
}: ExportReportModalProps) {
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();

  if (!isOpen) return null;

  const symbol = getCurrencySymbol(trip.baseCurrency);
  const getParticipant = (id: string) => trip.participants.find((p) => p.id === id);
  const avgPerPerson = trip.participants.length > 0 ? totalSpending / trip.participants.length : 0;
  const packedCount = trip.packingList.filter((i) => i.isPacked).length;
  const visitedCount = trip.itinerary.filter((i) => i.status === 'visited').length;

  const generatePlainTextSummary = () => {
    let text = `🧭 ЗВІТ ПОДОРОЖІ: ${trip.name.toUpperCase()}\n`;
    text += `📍 Локація: ${trip.destination}\n`;
    text += `📅 Дати: ${trip.startDate} — ${trip.endDate}\n`;
    text += `👥 Учасники: ${trip.participants.map((p) => p.name).join(', ')}\n\n`;
    text += `💰 ФІНАНСИ:\n`;
    text += `• Загальний бюджет: ${totalSpending.toLocaleString('uk-UA')} ${symbol}\n`;
    text += `• Середнє на людину: ${Math.round(avgPerPerson).toLocaleString('uk-UA')} ${symbol}\n\n`;
    text += `🔄 ОПТИМАЛЬНІ РОЗРАХУНКИ (MIN-CASH-FLOW):\n`;
    if (simplifiedDebts.length === 0) {
      text += `✅ Усі борги закриті! Баланс нульовий.\n`;
    } else {
      simplifiedDebts.forEach((d) => {
        const from = getParticipant(d.fromParticipantId)?.name || 'Учасник';
        const to = getParticipant(d.toParticipantId);
        const cardDetails = to?.cardNumber
          ? `\n  💳 Картка ${to.bankName || 'банку'}: ${to.cardNumber}${to.paymentLink ? ` (${to.paymentLink})` : ''}`
          : '';
        text += `• ${from} ➔ переказує ${d.amount.toFixed(2)} ${symbol} ➔ ${to?.name || 'Учасник'}${cardDetails}\n`;
      });
    }
    text += `\n📦 Збори речей: ${packedCount}/${trip.packingList.length} зібрано\n`;
    text += `🗺️ Маршрут: ${visitedCount}/${trip.itinerary.length} точок відвідано\n`;
    text += `\nСтворено за допомогою платформи TripSplit`;
    return text;
  };

  const handleCopy = async () => {
    const ok = await copyToClipboard(generatePlainTextSummary());
    if (ok) {
      setCopied(true);
      showToast('Звіт скопійовано у буфер обміну', 'success');
      setTimeout(() => setCopied(false), 2500);
    } else {
      showToast('Не вдалося скопіювати звіт', 'error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Паспорт і звіт подорожі"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white dark:bg-neutral-900 rounded-xl max-w-2xl w-full shadow-sm border border-neutral-200 dark:border-neutral-800 overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
            <div>
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-base">Паспорт &amp; Звіт подорожі</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Підсумковий звіт для чату або друку</p>
            </div>
          </div>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 p-1 rounded-lg transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Paper Canvas */}
        <div className="p-6 sm:p-8 space-y-6 max-h-[75vh] overflow-y-auto bg-neutral-50/50 dark:bg-neutral-950/30">
          <div className="bg-white dark:bg-neutral-900 p-6 sm:p-8 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-6">
            {/* Title Block */}
            <div className="border-b border-neutral-200 dark:border-neutral-700 pb-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-accent">
                    Офіційний звіт TripSplit
                  </span>
                  <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">{trip.name}</h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                    📍 {trip.destination} • 📅 {trip.startDate} — {trip.endDate}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold font-mono-num text-neutral-900 dark:text-neutral-100">
                    {totalSpending.toLocaleString('uk-UA')} {symbol}
                  </div>
                  <span className="text-[11px] text-neutral-400 dark:text-neutral-500 font-semibold uppercase">Загальні витрати</span>
                </div>
              </div>
            </div>

            {/* Balances Summary */}
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-3">
                1. Баланси учасників
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {trip.participants.map((p) => {
                  const b = balances[p.id];
                  const net = b?.netBalance ?? 0;
                  return (
                    <div key={p.id} className="p-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800">
                      <div className="font-semibold text-xs text-neutral-800 dark:text-neutral-200 truncate">{p.name}</div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono-num">
                        Сплатив: {Math.round(b?.totalPaid ?? 0)} {symbol}
                      </div>
                      <div
                        className={`text-xs font-bold font-mono-num mt-1 ${
                          net > 0 ? 'text-emerald-600 dark:text-emerald-400' : net < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-neutral-600 dark:text-neutral-400'
                        }`}
                      >
                        {net > 0 ? `+${net.toFixed(2)} ${symbol}` : `${net.toFixed(2)} ${symbol}`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Settlement Transfers */}
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-3">
                2. Оптимальні взаєморозрахунки (Min-Cash-Flow)
              </h4>
              {simplifiedDebts.length === 0 ? (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs font-semibold rounded-lg border border-emerald-200 dark:border-emerald-800">
                  Усі борги закриті! Всі учасники в нулі.
                </div>
              ) : (
                <div className="space-y-2">
                  {simplifiedDebts.map((d, i) => {
                    const from = getParticipant(d.fromParticipantId)?.name || 'Учасник';
                    const to = getParticipant(d.toParticipantId);
                    return (
                      <div key={i} className="p-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                            <strong className="text-rose-600 dark:text-rose-400">{from}</strong>{' '}
                            ➔ переказує ➔{' '}
                            <strong className="text-emerald-600 dark:text-emerald-400">{to?.name || 'Учасник'}</strong>
                          </span>
                          <span className="text-sm font-bold font-mono-num text-neutral-900 dark:text-neutral-100">
                            {d.amount.toFixed(2)} {symbol}
                          </span>
                        </div>
                        {to?.cardNumber && (
                          <div className="text-[11px] font-mono-num text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5 pt-0.5">
                            <span>💳 {to.bankName || 'Картка'}: {to.cardNumber}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Expenses Breakdown */}
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-3">
                3. Реєстр чеків ({trip.expenses.length})
              </h4>
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                {trip.expenses.map((e) => {
                  const payer = getParticipant(e.paidById)?.name;
                  return (
                    <div key={e.id} className="py-2 flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-neutral-800 dark:text-neutral-200">{e.title}</span>
                        <span className="text-neutral-400 dark:text-neutral-500 ml-2 font-medium">({payer})</span>
                      </div>
                      <span className="font-semibold font-mono-num text-neutral-900 dark:text-neutral-100">
                        {e.amount} {e.currency}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-white dark:bg-neutral-900 px-6 py-4 border-t border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 transition"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-700 dark:text-emerald-400">Скопійовано для чату!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-neutral-600 dark:text-neutral-400" />
                <span>Скопіювати в Telegram</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-neutral-950 dark:bg-neutral-100 hover:bg-neutral-700 dark:hover:bg-neutral-300 text-white dark:text-neutral-900 transition shadow-sm"
            >
              <Printer className="w-4 h-4" />
              <span>Друк / PDF</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
            >
              Закрити
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
