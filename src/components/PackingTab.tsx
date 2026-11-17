import { useState } from 'react';
import { Trip } from '../domain/types';
import { CheckCircle2, Circle, Users, CheckSquare, Plus, Trash2 } from 'lucide-react';

interface PackingTabProps {
  trip: Trip;
  onToggleItem: (itemId: string) => void;
  onOpenAddModal: () => void;
  onDeleteItem: (itemId: string) => void;
}

export function PackingTab({
  trip,
  onToggleItem,
  onOpenAddModal,
  onDeleteItem,
}: PackingTabProps) {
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

  const filterBtn = (val: 'all' | 'group' | 'personal', label: string) => (
    <button
      onClick={() => setFilter(val)}
      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
        filter === val
          ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900'
          : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-6">
      {/* Header and Progress */}
      <div className="card-theme p-5 sm:p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
              Спільний чек-лист зборів
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
              Хто за що відповідає, щоб нічого не забути і не брати зайвого
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">Готовність:</span>
              <div className="text-xl font-bold text-neutral-900 dark:text-neutral-100 font-mono-num">
                {packedCount} / {totalCount}{' '}
                <span className="text-xs font-semibold text-accent">({progressPct}%)</span>
              </div>
            </div>
            <button
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-neutral-900 dark:bg-neutral-100 hover:bg-neutral-800 dark:hover:bg-neutral-200 text-white dark:text-neutral-900 transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Додати річ</span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-neutral-100 dark:bg-neutral-800 rounded-full h-2 overflow-hidden">
          <div
            className="bg-emerald-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Filter Pills */}
        <div className="flex gap-2 mt-4">
          {filterBtn('all', `Усі речі (${totalCount})`)}
          {filterBtn('group', `Спільне (${trip.packingList.filter((i) => i.isGroupItem).length})`)}
          {filterBtn('personal', `Особисте (${trip.packingList.filter((i) => !i.isGroupItem).length})`)}
        </div>
      </div>

      {/* Items List */}
      <div className="card-theme rounded-xl border border-neutral-200/80 dark:border-neutral-800 shadow-sm divide-y divide-neutral-100 dark:divide-neutral-800 overflow-hidden">
        {items.length === 0 ? (
          <div className="py-12 text-center text-neutral-400 dark:text-neutral-500">
            <CheckSquare className="w-12 h-12 mx-auto mb-2 opacity-40" />
            <p className="text-sm font-semibold">Список порожній</p>
            <button
              onClick={onOpenAddModal}
              className="mt-3 text-xs font-semibold text-accent hover:underline"
            >
              + Додати першу річ
            </button>
          </div>
        ) : (
          items.map((item) => {
            const participant = getParticipant(item.assignedToParticipantId);
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => onToggleItem(item.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onToggleItem(item.id);
                  }
                }}
                className={`p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer transition hover:bg-neutral-50 dark:hover:bg-neutral-800/50 ${
                  item.isPacked ? 'bg-neutral-50/50 dark:bg-neutral-800/20' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleItem(item.id);
                    }}
                    className="shrink-0 transition-transform"
                    title={item.isPacked ? 'Позначити як не зібрано' : 'Позначити як зібрано'}
                  >
                    {item.isPacked ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    ) : (
                      <Circle className="w-5 h-5 text-neutral-300 dark:text-neutral-600" />
                    )}
                  </button>

                  <div className="min-w-0">
                    <span
                      className={`font-medium text-sm sm:text-base block truncate ${
                        item.isPacked
                          ? 'line-through text-neutral-400 dark:text-neutral-600'
                          : 'text-neutral-900 dark:text-neutral-100'
                      }`}
                    >
                      {item.title}
                    </span>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[11px] font-medium text-neutral-400 dark:text-neutral-500 capitalize">
                        {item.category}
                      </span>
                      {item.isGroupItem && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-800">
                          <Users className="w-2.5 h-2.5" /> Спільне
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {/* Responsible Participant Badge */}
                  {participant ? (
                    <div className="flex items-center gap-1.5 bg-neutral-50 dark:bg-neutral-800 px-2.5 py-1 rounded-full border border-neutral-200 dark:border-neutral-700">
                      <div
                        className="w-4 h-4 rounded-full text-[10px] text-white flex items-center justify-center font-bold"
                        style={{ backgroundColor: participant.avatarColor }}
                      >
                        {participant.name[0]}
                      </div>
                      <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                        Бере: <strong className="font-semibold">{participant.name}</strong>
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs font-medium text-neutral-400 dark:text-neutral-500">Особисте</span>
                  )}

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteItem(item.id);
                    }}
                    className="text-neutral-300 dark:text-neutral-600 hover:text-rose-500 p-1 transition"
                    title="Видалити"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
