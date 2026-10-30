import { Trip, ParticipantSummary, SimplifiedDebt } from '../domain/types';
import { ArrowRight, CheckCircle2, Sparkles, ArrowRightLeft } from 'lucide-react';

interface SettlementsTabProps {
  trip: Trip;
  balances: Record<string, ParticipantSummary>;
  simplifiedDebts: SimplifiedDebt[];
  onSettleDebt: (fromId: string, toId: string, amount: number) => void;
}

export function SettlementsTab({
  trip,
  balances,
  simplifiedDebts,
  onSettleDebt,
}: SettlementsTabProps) {
  const getParticipant = (id: string) => {
    return trip.participants.find((p) => p.id === id);
  };

  const isAllSettled = simplifiedDebts.length === 0;

  return (
    <div className="space-y-6">
      {/* Algorithm Explainer Banner */}
      <div className="bg-gradient-to-r from-indigo-900 to-slate-900 text-white p-6 rounded-3xl shadow-lg relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 backdrop-blur-md border border-white/20 mb-3 text-emerald-300">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Greedy Min-Cash-Flow Algorithm • Графова оптимізація
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight mb-2">
            Розумне погашення боргів
          </h2>
          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
            Замість десятків заплутаних переказів між усіма друзями система обчислює чисті баланси 
            та зводить розрахунки до <strong>мінімальної кількості прямих транзакцій</strong> (не більше ніж N - 1).
          </p>
        </div>
      </div>

      {/* Participant Net Balances Grid */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6">
        <h3 className="font-extrabold text-slate-900 text-base mb-4 flex items-center justify-between">
          <span>Фінансовий баланс учасників</span>
          <span className="text-xs font-semibold text-slate-400">Базова валюта: {trip.baseCurrency}</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {trip.participants.map((p) => {
            const summary = balances[p.id] || { totalPaid: 0, totalOwed: 0, netBalance: 0 };
            const isPositive = summary.netBalance > 0;
            const isZero = Math.abs(summary.netBalance) < 0.01;

            return (
              <div
                key={p.id}
                className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <div
                      className="w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-xs"
                      style={{ backgroundColor: p.avatarColor }}
                    >
                      {p.name[0]}
                    </div>
                    <span className="font-bold text-slate-900 text-sm truncate">{p.name}</span>
                  </div>

                  <div className="text-xs text-slate-500 space-y-1 mb-3">
                    <div className="flex justify-between">
                      <span>Сплатив усього:</span>
                      <strong className="text-slate-700">{Math.round(summary.totalPaid)} ₴</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Частка витрат:</span>
                      <strong className="text-slate-700">{Math.round(summary.totalOwed)} ₴</strong>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Баланс:
                  </span>
                  <span
                    className={`font-black text-sm ${
                      isZero
                        ? 'text-slate-500'
                        : isPositive
                        ? 'text-emerald-600'
                        : 'text-rose-600'
                    }`}
                  >
                    {isZero ? '0.00 ₴' : isPositive ? `+${summary.netBalance.toFixed(2)} ₴` : `${summary.netBalance.toFixed(2)} ₴`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Optimized Transactions Cards */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5 text-indigo-600" />
              Оптимальні перекази для закриття боргів
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Зробіть ці перекази на карту, щоб повністю закрити всі витрати поїздки
            </p>
          </div>
          <span className="text-xs font-bold bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full border border-indigo-200">
            {simplifiedDebts.length} перекази
          </span>
        </div>

        {isAllSettled ? (
          <div className="text-center py-10 bg-emerald-50/50 rounded-xl border border-emerald-200/60 p-6">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2 animate-bounce" />
            <h4 className="font-black text-slate-900 text-lg">Усі розрахунки повністю закрито!</h4>
            <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto">
              Ніхто нікому нічого не винен. Баланс подорожі абсолютно ідеальний.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {simplifiedDebts.map((debt, index) => {
              const fromPerson = getParticipant(debt.fromParticipantId);
              const toPerson = getParticipant(debt.toParticipantId);

              return (
                <div
                  key={index}
                  className="p-4 rounded-xl border border-slate-200/80 bg-white hover:border-indigo-300 transition shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    {/* Debtor */}
                    <div className="flex items-center gap-2">
                      <div
                        className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-xs"
                        style={{ backgroundColor: fromPerson?.avatarColor }}
                      >
                        {fromPerson?.name[0]}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{fromPerson?.name}</div>
                        <span className="text-[11px] text-rose-500 font-semibold">переказує</span>
                      </div>
                    </div>

                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />

                    {/* Creditor */}
                    <div className="flex items-center gap-2">
                      <div
                        className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-xs"
                        style={{ backgroundColor: toPerson?.avatarColor }}
                      >
                        {toPerson?.name[0]}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{toPerson?.name}</div>
                        <span className="text-[11px] text-emerald-600 font-semibold">отримує</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    <div className="text-left sm:text-right">
                      <div className="text-lg font-black text-slate-900">
                        {debt.amount.toFixed(2)} ₴
                      </div>
                      <span className="text-[10px] text-slate-400 font-semibold uppercase">Прямий переказ</span>
                    </div>

                    <button
                      onClick={() => onSettleDebt(debt.fromParticipantId, debt.toParticipantId, debt.amount)}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition shadow-xs flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Позначити сплаченим
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
