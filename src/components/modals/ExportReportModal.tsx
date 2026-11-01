import { useState } from 'react';
import { Trip, ParticipantSummary, SimplifiedDebt } from '../../domain/types';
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
  if (!isOpen) return null;

  const [copied, setCopied] = useState(false);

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
    text += `• Загальний бюджет: ${totalSpending.toLocaleString('uk-UA')} ₴\n`;
    text += `• Середнє на людину: ${Math.round(avgPerPerson).toLocaleString('uk-UA')} ₴\n\n`;
    text += `🔄 ОПТИМАЛЬНІ РОЗРАХУНКИ (MIN-CASH-FLOW):\n`;
    if (simplifiedDebts.length === 0) {
      text += `✅ Усі борги закриті! Баланс нульовий.\n`;
    } else {
      simplifiedDebts.forEach((d) => {
        const from = getParticipant(d.fromParticipantId)?.name;
        const to = getParticipant(d.toParticipantId)?.name;
        text += `• ${from} ➔ переказує ${d.amount.toFixed(2)} ₴ ➔ ${to}\n`;
      });
    }
    text += `\n📦 Збори речей: ${packedCount}/${trip.packingList.length} зібрано\n`;
    text += `🗺️ Маршрут: ${visitedCount}/${trip.itinerary.length} точок відвідано\n`;
    text += `\nСтворено за допомогою платформи TripSplit`;
    return text;
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generatePlainTextSummary());
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-zinc-900 rounded-3xl max-w-2xl w-full shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden my-8">
        {/* Header */}
        <div className="bg-zinc-950 dark:bg-zinc-800 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: "var(--accent)" }}>
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">Паспорт &amp; Звіт подорожі</h3>
              <p className="text-xs text-zinc-400">Підсумковий звіт для чату або друку</p>
            </div>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-white p-1 rounded-lg transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Paper Canvas */}
        <div className="p-6 sm:p-8 space-y-6 max-h-[75vh] overflow-y-auto bg-zinc-50/50 dark:bg-zinc-950/30">
          <div className="bg-white dark:bg-zinc-900 p-6 sm:p-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-6">
            {/* Title Block */}
            <div className="border-b border-zinc-200 dark:border-zinc-700 pb-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-accent">
                    Офіційний звіт TripSplit
                  </span>
                  <h2 className="text-2xl font-black text-zinc-900 dark:text-zinc-100">{trip.name}</h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                    📍 {trip.destination} • 📅 {trip.startDate} — {trip.endDate}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xl font-black text-zinc-900 dark:text-zinc-100">
                    {totalSpending.toLocaleString('uk-UA')} ₴
                  </div>
                  <span className="text-[11px] text-zinc-400 dark:text-zinc-500 font-semibold uppercase">Загальні витрати</span>
                </div>
              </div>
            </div>

            {/* Balances Summary */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-3">
                1. Баланси учасників
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {trip.participants.map((p) => {
                  const b = balances[p.id];
                  const net = b?.netBalance ?? 0;
                  return (
                    <div key={p.id} className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800">
                      <div className="font-bold text-xs text-zinc-800 dark:text-zinc-200 truncate">{p.name}</div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Сплатив: {Math.round(b?.totalPaid ?? 0)} ₴
                      </div>
                      <div
                        className={`text-xs font-black mt-1 ${
                          net > 0 ? 'text-emerald-600 dark:text-emerald-400' : net < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-600 dark:text-zinc-400'
                        }`}
                      >
                        {net > 0 ? `+${net.toFixed(2)} ₴` : `${net.toFixed(2)} ₴`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Settlement Transfers */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-3">
                2. Оптимальні взаєморозрахунки (Min-Cash-Flow)
              </h4>
              {simplifiedDebts.length === 0 ? (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs font-bold rounded-xl border border-emerald-200 dark:border-emerald-800">
                  🎉 Усі борги закриті! Всі учасники в нулі.
                </div>
              ) : (
                <div className="space-y-2">
                  {simplifiedDebts.map((d, i) => {
                    const from = getParticipant(d.fromParticipantId)?.name;
                    const to = getParticipant(d.toParticipantId)?.name;
                    return (
                      <div key={i} className="flex items-center justify-between p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800">
                        <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                          <strong className="text-rose-600 dark:text-rose-400">{from}</strong>{' '}
                          ➔ переказує ➔{' '}
                          <strong className="text-emerald-600 dark:text-emerald-400">{to}</strong>
                        </span>
                        <span className="text-sm font-black text-zinc-900 dark:text-zinc-100">
                          {d.amount.toFixed(2)} ₴
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Expenses Breakdown */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-3">
                3. Реєстр чеків ({trip.expenses.length})
              </h4>
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
                {trip.expenses.map((e) => {
                  const payer = getParticipant(e.paidById)?.name;
                  return (
                    <div key={e.id} className="py-2 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-zinc-800 dark:text-zinc-200">{e.title}</span>
                        <span className="text-zinc-400 dark:text-zinc-500 ml-2 font-medium">({payer})</span>
                      </div>
                      <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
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
        <div className="bg-white dark:bg-zinc-900 px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 transition"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-700 dark:text-emerald-400">Скопійовано для чату!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-zinc-600 dark:text-zinc-400" />
                <span>Скопіювати в Telegram</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-700 dark:hover:bg-zinc-300 text-white dark:text-zinc-900 transition shadow-xs"
            >
              <Printer className="w-4 h-4" />
              <span>Друк / PDF</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              Закрити
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
