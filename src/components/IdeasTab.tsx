import { TRIP_TEMPLATES } from '../domain/templates';
import { Clock, Wallet, CheckCircle, ArrowRight, Check } from 'lucide-react';

interface IdeasTabProps {
  onSelectTemplate: (templateId: string) => void;
  currentTripId?: string;
}

export function IdeasTab({ onSelectTemplate, currentTripId }: IdeasTabProps) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card-theme p-6 rounded-xl border border-neutral-200 dark:border-neutral-800">
        <div className="max-w-2xl">
          <h2 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight mb-1">
            Куди з'їздити з друзями на вікенд?
          </h2>
          <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400">
            Обирайте будь-який шаблон нижче: програма <strong>миттєво завантажить</strong> повноцінний маршрут по днях,{' '}
            список спорядження, учасників та чеки з розрахунком боргів!
          </p>
        </div>
      </div>

      {/* Grid of Templates */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {TRIP_TEMPLATES.map((tmpl) => {
          const isActive =
            (tmpl.id === 'tmpl-karpaty' && currentTripId?.includes('karpaty')) ||
            (tmpl.id === 'tmpl-krakow' && currentTripId?.includes('krakow')) ||
            (tmpl.id === 'tmpl-shatsk' && currentTripId?.includes('shatsk'));

          return (
            <div
              key={tmpl.id}
              className={`bg-white dark:bg-neutral-900 rounded-xl border transition p-6 flex flex-col justify-between shadow-xs ${
                isActive
                  ? 'border-indigo-500 dark:border-indigo-500 ring-2 ring-indigo-500/20'
                  : 'border-neutral-200 dark:border-neutral-800'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-4xl select-none">{tmpl.imageEmoji}</span>
                    <div>
                      <h3 className="font-bold text-neutral-900 dark:text-neutral-100 text-base sm:text-lg">
                        {tmpl.title}
                      </h3>
                      <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{tmpl.destination}</p>
                    </div>
                  </div>
                  {isActive && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                      <Check className="w-3 h-3" /> Активна
                    </span>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mb-4 leading-relaxed">
                  {tmpl.description}
                </p>

                {/* Meta pills */}
                <div className="flex flex-wrap gap-2 text-xs mb-4">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-medium">
                    <Clock className="w-3.5 h-3.5 text-neutral-400 dark:text-neutral-500" />
                    {tmpl.duration}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 font-semibold border border-emerald-200/60 dark:border-emerald-800">
                    <Wallet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    {tmpl.budgetEstimate}
                  </span>
                </div>

                {/* Highlights */}
                <div className="mb-4">
                  <span className="text-[11px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider block mb-1.5">
                    Головні активності:
                  </span>
                  <ul className="space-y-1">
                    {tmpl.suggestedHighlights.map((hl, i) => (
                      <li key={i} className="text-xs text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                        <CheckCircle className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400 shrink-0" />
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Suggested Gear */}
                <div className="mb-5">
                  <span className="text-[11px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider block mb-1.5">
                    Що беремо:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {tmpl.suggestedPacking.map((gear, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-neutral-50 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-700"
                      >
                        {gear}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <button
                onClick={() => onSelectTemplate(tmpl.id)}
                className={`w-full py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs ${
                  isActive
                    ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                    : 'bg-neutral-900 dark:bg-neutral-100 hover:bg-neutral-700 dark:hover:bg-neutral-300 text-white dark:text-neutral-900'
                }`}
              >
                <span>{isActive ? 'Поточна подорож (відкрити)' : 'Завантажити цей шаблон подорожі'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
