import { useState } from 'react';
import { Trip } from '../domain/types';
import { CheckCircle2, Circle, Users, CheckSquare } from 'lucide-react';

interface PackingTabProps {
  trip: Trip;
  onToggleItem: (itemId: string) => void;
}

export function PackingTab({ trip, onToggleItem }: PackingTabProps) {
  const [filter, setFilter] = useState<'all' | 'group' | 'personal'>('all');

  const items = trip.packingList.filter((item) => {
    if (filter === 'group') return item.isGroupItem;
    if (filter === 'personal') return !item.isGroupItem;
    return true;
  });

  const packedCount = trip.packingList.filter((i) => i.isPacked).length;
  const totalCount = trip.packingList.length;
  const progressPct = totalCount > 0 ? Math.round((packedCount / totalCount) * 100) : 0;

  const getParticipant = (id?: string) => {
    return trip.participants.find((p) => p.id === id);
  };

  return (
    <div className="space-y-6">
      {/* Header and Progress */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <CheckSquare className="w-6 h-6 text-indigo-600" />
              Спільний чек-лист зборів
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Хто за що відповідає, щоб нічого не забути і не брати зайвого
            </p>
          </div>

          <div className="text-right">
            <span className="text-xs font-bold text-slate-500">Готовність компанії:</span>
            <div className="text-2xl font-black text-slate-900">
              {packedCount} / {totalCount} <span className="text-sm font-semibold text-indigo-600">({progressPct}%)</span>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
          <div
            className="bg-indigo-600 h-2.5 rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Filter Pills */}
        <div className="flex gap-2 mt-5">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              filter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Усі речі ({totalCount})
          </button>
          <button
            onClick={() => setFilter('group')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              filter === 'group'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Спільне спорядження ({trip.packingList.filter((i) => i.isGroupItem).length})
          </button>
          <button
            onClick={() => setFilter('personal')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              filter === 'personal'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Особисте ({trip.packingList.filter((i) => !i.isGroupItem).length})
          </button>
        </div>
      </div>

      {/* Items List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs divide-y divide-slate-100 overflow-hidden">
        {items.map((item) => {
          const participant = getParticipant(item.assignedToParticipantId);
          return (
            <div
              key={item.id}
              onClick={() => onToggleItem(item.id)}
              className={`p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer transition hover:bg-slate-50 ${
                item.isPacked ? 'bg-slate-50/50' : ''
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <button
                  className="shrink-0 text-slate-300 hover:text-indigo-600 transition"
                  title={item.isPacked ? 'Позначити як не зібрано' : 'Позначити як зібрано'}
                >
                  {item.isPacked ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-300" />
                  )}
                </button>

                <div className="min-w-0">
                  <span
                    className={`font-semibold text-sm sm:text-base block truncate ${
                      item.isPacked ? 'line-through text-slate-400' : 'text-slate-900'
                    }`}
                  >
                    {item.title}
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px] font-medium text-slate-400 capitalize">
                      {item.category}
                    </span>
                    {item.isGroupItem && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                        <Users className="w-2.5 h-2.5" /> Спільне
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Responsible Participant Badge */}
              {participant ? (
                <div className="flex items-center gap-1.5 shrink-0 bg-slate-50 px-2.5 py-1 rounded-full border border-slate-200/80">
                  <div
                    className="w-4 h-4 rounded-full text-[10px] text-white flex items-center justify-center font-bold"
                    style={{ backgroundColor: participant.avatarColor }}
                  >
                    {participant.name[0]}
                  </div>
                  <span className="text-xs font-semibold text-slate-700">
                    Бере: <strong>{participant.name}</strong>
                  </span>
                </div>
              ) : (
                <span className="text-xs font-medium text-slate-400 shrink-0">Особисте</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
