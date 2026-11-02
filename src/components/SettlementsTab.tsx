import { Trip, ParticipantSummary, SimplifiedDebt } from '../domain/types';
import { KittySummary } from '../domain/calculator/kittyEngine';
import { GroupKittyWidget } from './GroupKittyWidget';
import { ArrowRight, CheckCircle2, Sparkles, ArrowRightLeft } from 'lucide-react';

interface SettlementsTabProps {
  trip: Trip;
  balances: Record<string, ParticipantSummary>;
  simplifiedDebts: SimplifiedDebt[];
  onSettleDebt: (fromId: string, toId: string, amount: number) => void;
  kittySummary: KittySummary;
  onEnableKitty: (amountPerPerson: number) => void;
  onAddKittyContribution: (amountPerPerson: number, notes?: string) => void;
  onToggleKitty?: (enabled: boolean) => void;
  onOpenAddExpense?: () => void;
}

export function SettlementsTab({
  trip,
  balances,
  simplifiedDebts,
  onSettleDebt,
  kittySummary,
  onEnableKitty,
  onAddKittyContribution,
  onToggleKitty,
  onOpenAddExpense,
}: SettlementsTabProps) {
  const getParticipant = (id: string) => {
    return trip.participants.find((p) => p.id === id);
  };

  const isAllSettled = simplifiedDebts.length === 0;

  return (
    <div className="space-y-6">
      {/* Group Kitty / Shared Fund Widget */}
      <GroupKittyWidget
        trip={trip}
        kittySummary={kittySummary}
        onEnableKitty={onEnableKitty}
        onAddContribution={onAddKittyContribution}
        onToggleKitty={onToggleKitty}
        onOpenAddExpense={onOpenAddExpense}
      />

      {/* Algorithm Explainer Banner */}
      <div className="bg-zinc-950 dark:bg-zinc-900 text-white p-6 rounded-3xl shadow-lg border border-zinc-800">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-zinc-800 text-emerald-400 border border-zinc-700 mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Greedy Min-Cash-Flow Algorithm • Графова оптимізація</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight mb-2">
            Розумне погашення боргів
          </h2>
          <p className="text-zinc-300 dark:text-zinc-400 text-xs sm:text-sm leading-relaxed">
            Замість десятків заплутаних переказів між усіма друзями система обчислює чисті баланси 
            та зводить розрахунки до <strong>мінімальної кількості прямих транзакцій</strong> (не більше ніж N - 1).
          </p>
        </div>
      </div>

      {/* Participant Net Balances Grid */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200/90 dark:border-zinc-800 shadow-xs p-5 sm:p-6">
        <h3 className="font-extrabold text-zinc-900 dark:text-zinc-100 text-base mb-4 flex items-center justify-between">
          <span>Фінансовий баланс учасників</span>
          <span className="text-xs font-semibold text-zinc-400">Базова валюта: {trip.baseCurrency}</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {trip.participants.map((p) => {
            const summary = balances[p.id] || { totalPaid: 0, totalOwed: 0, netBalance: 0 };
            const isPositive = summary.netBalance > 0;
            const isZero = Math.abs(summary.netBalance) < 0.01;

            return (
              <div
                key={p.id}
                className="p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/40 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <div
                      className="w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-xs"
                      style={{ backgroundColor: p.avatarColor }}
                    >
                      {p.name[0]}
                    </div>
                    <span className="font-bold text-zinc-900 dark:text-zinc-100 text-sm truncate">
                      {p.name}
                    </span>
                  </div>

                  <div className="text-xs text-zinc-500 dark:text-zinc-400 space-y-1 mb-3">
                    <div className="flex justify-between">
                      <span>Сплатив усього:</span>
                      <strong className="text-zinc-700 dark:text-zinc-300">
                        {Math.round(summary.totalPaid)} {trip.baseCurrency === 'UAH' ? '₴' : trip.baseCurrency}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Частка витрат:</span>
                      <strong className="text-zinc-700 dark:text-zinc-300">
                        {Math.round(summary.totalOwed)} {trip.baseCurrency === 'UAH' ? '₴' : trip.baseCurrency}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-zinc-200/60 dark:border-zinc-800 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Баланс:
                  </span>
                  <span
                    className={`font-black text-sm ${
                      isZero
                        ? 'text-zinc-400'
                        : isPositive
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {isZero
                      ? '0.00'
                      : isPositive
                      ? `+${summary.netBalance.toFixed(2)}`
                      : `${summary.netBalance.toFixed(2)}`}{' '}
                    {trip.baseCurrency === 'UAH' ? '₴' : trip.baseCurrency}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Optimized Transactions Cards */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200/90 dark:border-zinc-800 shadow-xs p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-extrabold text-zinc-900 dark:text-zinc-100 text-base flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5 text-indigo-500" />
              Оптимальні перекази для закриття боргів
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Зробіть ці перекази, щоб повністю закрити всі взаємні витрати
            </p>
          </div>
          <span className="text-xs font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-2.5 py-1 rounded-full border border-zinc-200 dark:border-zinc-700">
            {simplifiedDebts.length} перекази
          </span>
        </div>

        {isAllSettled ? (
          <div className="text-center py-10 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-2xl border border-emerald-200/60 dark:border-emerald-800/40 p-6">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
            <h4 className="font-black text-zinc-900 dark:text-zinc-100 text-lg">
              Усі розрахунки повністю закрито!
            </h4>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 max-w-md mx-auto">
              Ніхто нікому нічого не винен. Баланс подорожі абсолютно ідеальний.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {simplifiedDebts.map((debt, index) => {
              const fromPerson = getParticipant(debt.fromParticipantId);
              const toPerson = getParticipant(debt.toParticipantId);

              return (
                <div
                  key={index}
                  className="p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-400 dark:hover:border-zinc-700 transition shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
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
                        <div className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">{fromPerson?.name}</div>
                        <span className="text-[11px] text-rose-500 font-semibold">переказує</span>
                      </div>
                    </div>

                    <ArrowRight className="w-4 h-4 text-zinc-400 shrink-0" />

                    {/* Creditor */}
                    <div className="flex items-center gap-2">
                      <div
                        className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-xs"
                        style={{ backgroundColor: toPerson?.avatarColor }}
                      >
                        {toPerson?.name[0]}
                      </div>
                      <div>
                        <div className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">{toPerson?.name}</div>
                        <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">отримує</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100 dark:border-zinc-800">
                    <div className="text-left sm:text-right">
                      <div className="text-lg font-black text-zinc-900 dark:text-zinc-100">
                        {debt.amount.toFixed(2)} {trip.baseCurrency === 'UAH' ? '₴' : trip.baseCurrency}
                      </div>
                      <span className="text-[10px] text-zinc-400 font-semibold uppercase">Прямий переказ</span>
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
