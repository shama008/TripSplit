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

  const getParticipant = (id: string) => {
    return trip.participants.find((p) => p.id === id);
  };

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

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">Паспорт & Звіт подорожі</h3>
              <p className="text-xs text-slate-400">Підсумковий звіт для чату або друку</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Paper Canvas */}
        <div className="p-6 sm:p-8 space-y-6 max-h-[75vh] overflow-y-auto bg-slate-50/50">
          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs space-y-6">
            {/* Title Block */}
            <div className="border-b border-slate-200 pb-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600">
                    Офіційний звіт TripSplit
                  </span>
                  <h2 className="text-2xl font-black text-slate-900">{trip.name}</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    📍 {trip.destination} • 📅 {trip.startDate} — {trip.endDate}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xl font-black text-slate-900">
                    {totalSpending.toLocaleString('uk-UA')} ₴
                  </div>
                  <span className="text-[11px] text-slate-400 font-semibold uppercase">Загальні витрати</span>
                </div>
              </div>
            </div>

            {/* Balances Summary */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                1. Баланси учасників
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {trip.participants.map((p) => {
                  const b = balances[p.id];
                  const isPositive = (b?.netBalance ?? 0) > 0;
                  return (
                    <div key={p.id} className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50">
                      <div className="font-bold text-xs text-slate-800 truncate">{p.name}</div>
                      <div className="text-[11px] text-slate-500">
                        Сплатив: {Math.round(b?.totalPaid ?? 0)} ₴
                      </div>
                      <div
                        className={`text-xs font-black mt-1 ${
                          isPositive ? 'text-emerald-600' : (b?.netBalance ?? 0) < 0 ? 'text-rose-600' : 'text-slate-600'
                        }`}
                      >
                        {(b?.netBalance ?? 0) > 0 ? `+${b?.netBalance.toFixed(2)} ₴` : `${b?.netBalance.toFixed(2)} ₴`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Settlement Transfers */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                2. Оптимальні взаєморозрахунки (Min-Cash-Flow)
              </h4>
              {simplifiedDebts.length === 0 ? (
                <div className="p-3 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-200">
                  🎉 Усі борги закриті! Всі учасники в нулі.
                </div>
              ) : (
                <div className="space-y-2">
                  {simplifiedDebts.map((d, i) => {
                    const from = getParticipant(d.fromParticipantId)?.name;
                    const to = getParticipant(d.toParticipantId)?.name;
                    return (
                      <div
                        key={i}
                        className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white"
                      >
                        <span className="text-xs font-semibold text-slate-700">
                          <strong className="text-rose-600">{from}</strong> ➔ переказує ➔{' '}
                          <strong className="text-emerald-600">{to}</strong>
                        </span>
                        <span className="text-sm font-black text-slate-900">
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
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                3. Реєстр чеків ({trip.expenses.length})
              </h4>
              <div className="divide-y divide-slate-100 text-xs">
                {trip.expenses.map((e) => {
                  const payer = getParticipant(e.paidById)?.name;
                  return (
                    <div key={e.id} className="py-2 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-800">{e.title}</span>
                        <span className="text-slate-400 ml-2 font-medium">({payer})</span>
                      </div>
                      <span className="font-extrabold text-slate-900">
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
        <div className="bg-white px-6 py-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-700">Скопійовано для чату!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-slate-600" />
                <span>Скопіювати в Telegram</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition shadow-xs"
            >
              <Printer className="w-4 h-4" />
              <span>Друк / PDF</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
            >
              Закрити
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

