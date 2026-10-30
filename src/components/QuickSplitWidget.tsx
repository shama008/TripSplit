import { useState } from 'react';
import { Calculator, Users, CheckCircle2 } from 'lucide-react';
import { splitEqually, splitByPercentage, splitByShares } from '../domain/calculator/splitEngine';
import { SplitType } from '../domain/types';

export function QuickSplitWidget() {
  const [amount, setAmount] = useState<number>(1000);
  const [splitType, setSplitType] = useState<SplitType>('equal');
  const [peopleCount, setPeopleCount] = useState<number>(3);

  // Dynamic participant keys
  const participantNames = ['Олексій', 'Дарина', 'Максим', 'Юля'];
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
    // preset percentages for demo
    const defaultPcts = peopleCount === 2 ? [60, 40] : peopleCount === 3 ? [50, 30, 20] : [40, 30, 20, 10];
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
    const defaultShares = peopleCount === 2 ? [2, 1] : peopleCount === 3 ? [3, 2, 1] : [2, 2, 1, 1];
    const allocations = splitByShares(
      amount,
      activeParticipants.map((_, i) => ({ participantId: `p${i}`, shares: defaultShares[i] || 1 }))
    ).allocations;

    results = activeParticipants.map((name, i) => ({
      name,
      amount: allocations[i]?.amount ?? 0,
      detail: `${defaultShares[i]} частки (дні проживання)`,
    }));
  }

  const calculatedTotal = results.reduce((sum, r) => sum + r.amount, 0);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm sm:text-base">Живий калькулятор спліту</h3>
            <p className="text-xs text-slate-500">Математика без втрати копійок у реальному часі</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
          <CheckCircle2 className="w-3 h-3" />
          Penny-accurate
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        {/* Amount Input */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Сума чека (₴)</label>
          <input
            type="number"
            min="1"
            value={amount}
            onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition text-sm"
          />
        </div>

        {/* Split Type Selector */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Тип спліту</label>
          <select
            value={splitType}
            onChange={(e) => setSplitType(e.target.value as SplitType)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition text-sm bg-white"
          >
            <option value="equal">Порівну (Equal)</option>
            <option value="percentage">За відсотками (%)</option>
            <option value="shares">За частками / днями</option>
          </select>
        </div>

        {/* People Count Selector */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            <span className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> Учасників: {peopleCount}
            </span>
          </label>
          <div className="flex gap-1.5 pt-0.5">
            {[2, 3, 4].map((count) => (
              <button
                key={count}
                onClick={() => setPeopleCount(count)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition ${
                  peopleCount === count
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {count}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Calculated Breakdown */}
      <div className="bg-slate-50/80 rounded-xl p-3.5 border border-slate-200/60">
        <div className="text-xs font-semibold text-slate-500 mb-2.5 flex items-center justify-between">
          <span>Результат розподілу між друзями:</span>
          <span className="text-slate-700">
            Сума часток: <strong className="text-slate-900">{calculatedTotal.toFixed(2)} ₴</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
          {results.map((res, i) => (
            <div key={i} className="bg-white p-3 rounded-lg border border-slate-200/70 shadow-2xs">
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-slate-900 text-xs">{res.name}</span>
                <span className="font-extrabold text-indigo-600 text-sm">{res.amount.toFixed(2)} ₴</span>
              </div>
              <p className="text-[11px] text-slate-400">{res.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

