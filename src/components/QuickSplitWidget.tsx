import { useState } from 'react';
import { Calculator, Users } from 'lucide-react';
import { splitEqually, splitByPercentage, splitByShares } from '../domain/calculator/splitEngine';
import { SplitType, Trip } from '../domain/types';

interface QuickSplitWidgetProps {
  trip?: Trip;
}

export function QuickSplitWidget({ trip }: QuickSplitWidgetProps) {
  const currencySymbol = trip?.baseCurrency === 'UAH' ? '₴' : (trip?.baseCurrency || '₴');
  const participantNames = trip?.participants?.length
    ? trip.participants.map((p) => p.name)
    : ['Олексій', 'Дарина', 'Максим', 'Юля'];

  const initialPeople = Math.min(Math.max(participantNames.length, 2), 4);
  const [amount, setAmount] = useState<number>(1200);
  const [splitType, setSplitType] = useState<SplitType>('equal');
  const [peopleCount, setPeopleCount] = useState<number>(initialPeople);

  const activeParticipants = participantNames.slice(0, peopleCount);

  // Calculate live results
  let results: { name: string; amount: number; detail: string }[] = [];

  if (splitType === 'equal') {
    const allocations = splitEqually(
      amount,
      activeParticipants.map((_, i) => `p${i}`)
    );
    results = activeParticipants.map((name, i) => ({
      name,
      amount: allocations[i]?.amount ?? 0,
      detail: `Рівна частка (1/${peopleCount})`,
    }));
  } else if (splitType === 'percentage') {
    const defaultPcts =
      peopleCount === 2 ? [60, 40] : peopleCount === 3 ? [50, 30, 20] : [40, 30, 20, 10];
    const allocations = splitByPercentage(
      amount,
      activeParticipants.map((_, i) => ({ participantId: `p${i}`, percentage: defaultPcts[i] || 0 }))
    ).allocations;

    results = activeParticipants.map((name, i) => ({
      name,
      amount: allocations[i]?.amount ?? 0,
      detail: `${defaultPcts[i]}% від суми`,
    }));
  } else {
    // shares / days
    const defaultShares =
      peopleCount === 2 ? [2, 1] : peopleCount === 3 ? [3, 2, 1] : [2, 2, 1, 1];
    const allocations = splitByShares(
      amount,
      activeParticipants.map((_, i) => ({ participantId: `p${i}`, shares: defaultShares[i] || 1 }))
    ).allocations;

    results = activeParticipants.map((name, i) => ({
      name,
      amount: allocations[i]?.amount ?? 0,
      detail: `${defaultShares[i]} частки (дні)`,
    }));
  }

  const calculatedTotal = results.reduce((sum, r) => sum + r.amount, 0);

  return (
    <div className="card-theme rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-xs p-5 sm:p-6 transition-colors">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <Calculator className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
          <div>
            <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-sm sm:text-base">
              Калькулятор спліту
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Швидкий розрахунок часток за 3 моделями
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-5">
        {/* Amount Input */}
        <div>
          <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
            Сума чека ({currencySymbol})
          </label>
          <input
            type="number"
            min="1"
            step="any"
            value={amount}
            onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))}
            className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 font-bold focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10 focus:border-neutral-400 transition text-sm font-mono-num"
          />
        </div>

        {/* Split Type Selector */}
        <div>
          <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
            Тип спліту
          </label>
          <select
            value={splitType}
            onChange={(e) => setSplitType(e.target.value as SplitType)}
            className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10 focus:border-neutral-400 transition text-sm"
          >
            <option value="equal">Порівну (Equal)</option>
            <option value="percentage">За відсотками (%)</option>
            <option value="shares">За частками / днями</option>
          </select>
        </div>

        {/* People Count Selector */}
        <div>
          <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
            <span className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> Учасників: {peopleCount}
            </span>
          </label>
          <div className="flex gap-1.5 pt-0.5">
            {[2, 3, 4].map((count) => (
              <button
                key={count}
                onClick={() => setPeopleCount(count)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
                  peopleCount === count
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                }`}
              >
                {count}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Calculated Breakdown */}
      <div className="bg-neutral-50 dark:bg-neutral-800/50 rounded-xl p-3.5 border border-neutral-200/70 dark:border-neutral-800">
        <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-2.5 flex items-center justify-between">
          <span>Результат розподілу:</span>
          <span>
            Сума:{' '}
            <strong className="text-neutral-900 dark:text-neutral-100 font-mono-num font-semibold">
              {calculatedTotal.toFixed(2)} {currencySymbol}
            </strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
          {results.map((res, i) => (
            <div
              key={i}
              className="bg-white dark:bg-neutral-900 p-3 rounded-lg border border-neutral-200/80 dark:border-neutral-800 shadow-2xs"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-neutral-900 dark:text-neutral-100 text-xs">{res.name}</span>
                <span className="font-semibold text-accent text-sm font-mono-num">
                  {res.amount.toFixed(2)} {currencySymbol}
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 dark:text-neutral-500">{res.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
