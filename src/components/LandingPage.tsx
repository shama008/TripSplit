import { Trip } from '../domain/types';
import { DEMO_TRIP } from '../domain/demoData';
import {
  Compass,
  ArrowRight,
  Plus,
  Calendar,
  ShieldCheck,
  Zap,
  BookOpen,
} from 'lucide-react';
import { QuickSplitWidget } from './QuickSplitWidget';
import { MinCashFlowGraph } from './MinCashFlowGraph';

interface LandingPageProps {
  trip: Trip;
  tripsCount?: number;
  onOpenTripWorkspace: () => void;
  onOpenCreateTripModal: () => void;
  onOpenTemplates: () => void;
  onLoadDemoTrip: () => void;
  onOpenTripSwitcher?: () => void;
  onOpenGuideModal?: () => void;
}

export function LandingPage({
  trip,
  tripsCount,
  onOpenTripWorkspace,
  onOpenCreateTripModal,
  onOpenTemplates,
  onLoadDemoTrip,
  onOpenTripSwitcher,
  onOpenGuideModal,
}: LandingPageProps) {
  const isDemo = trip.id === DEMO_TRIP.id;

  return (
    <div className="space-y-16 pt-8 pb-16 sm:pt-14 sm:pb-20">
      {/* Hero Section */}
      <section className="text-center max-w-3xl mx-auto px-4">
        <h1 className="text-4xl sm:text-6xl font-bold text-neutral-900 dark:text-neutral-50 tracking-tight leading-[1.15] mb-6">
          Подорожуйте разом. <br className="hidden sm:inline" />
          <span className="text-accent">
            Рахуйте без стресу.
          </span>
        </h1>

        <p className="text-base sm:text-lg text-neutral-600 dark:text-neutral-400 max-w-2xl mx-auto leading-relaxed mb-8">
          TripSplit закриває повний цикл групових мандрівок: від маршруту по днях та спільних
          зборів спорядження до мультивалютного спліту чеків і зведення 15 хаотичних боргів
          усього до 2–3 прямих оплат.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={onOpenCreateTripModal}
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl text-sm font-semibold btn-accent transition shadow-sm flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Створити власну подорож</span>
          </button>

          <button
            onClick={() => {
              if (isDemo) {
                onLoadDemoTrip();
              }
              onOpenTripWorkspace();
            }}
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl text-sm font-semibold bg-neutral-900 dark:bg-neutral-800 hover:bg-neutral-800 dark:hover:bg-neutral-700 text-white transition flex items-center justify-center gap-2 max-w-full"
          >
            <Compass className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate max-w-[240px] sm:max-w-[280px]">
              {isDemo
                ? 'Відкрити демо-тур: Карпати'
                : `Відкрити поїздку: ${trip.name}`}
            </span>
          </button>

          <button
            onClick={onOpenTemplates}
            className="w-full sm:w-auto px-5 py-3.5 rounded-xl text-sm font-semibold bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition flex items-center justify-center gap-1.5 shrink-0"
          >
            <span>Готові напрямки</span>
            <ArrowRight className="w-4 h-4 text-neutral-400 shrink-0" />
          </button>

          {onOpenGuideModal && (
            <button
              onClick={onOpenGuideModal}
              className="w-full sm:w-auto px-5 py-3.5 rounded-xl text-sm font-semibold bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition flex items-center justify-center gap-1.5 shrink-0"
            >
              <BookOpen className="w-4 h-4 text-accent shrink-0" />
              <span>Як користуватись</span>
            </button>
          )}
        </div>
      </section>

      {/* Active Trip Quick Banner (if active) */}
      <section className="max-w-4xl mx-auto px-4">
        <div className="p-5 sm:p-6 rounded-xl card-theme border border-neutral-200 dark:border-neutral-800 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 flex-1 min-w-0 w-full">
            <div
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0 text-white shadow-sm mt-0.5 sm:mt-0"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Compass className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap min-w-0">
                <span className="text-[10px] sm:text-[11px] font-semibold text-accent uppercase tracking-wider shrink-0">
                  Активний робочий простір
                </span>
                <span className="text-neutral-400 text-xs shrink-0">•</span>
                <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium truncate max-w-[180px] sm:max-w-xs" title={trip.destination}>
                  {trip.destination}
                </span>
              </div>
              <h3 className="text-base sm:text-lg lg:text-xl font-bold text-neutral-900 dark:text-neutral-100 mt-0.5 line-clamp-1 break-words" title={trip.name}>
                {trip.name}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                {trip.participants.length} друзів • {trip.expenses.length} чеків зафіксовано •{' '}
                {trip.itinerary.length} точок маршруту
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto shrink-0 justify-end">
            {onOpenTripSwitcher && (
              <button
                onClick={onOpenTripSwitcher}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition flex items-center justify-center gap-1.5 shrink-0"
              >
                <Compass className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                <span>Мої подорожі ({tripsCount || 1})</span>
              </button>
            )}
            <button
              onClick={onOpenTripWorkspace}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold btn-accent transition flex items-center justify-center gap-1.5 shrink-0 shadow-sm whitespace-nowrap"
            >
              <span>Перейти до поїздки</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </section>

      {/* Interactive Split Sandbox Widget */}
      <section className="max-w-4xl mx-auto px-4">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
            Спробуйте живий калькулятор спліту
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Банківська точність без втрати копійок для 4 різних сценаріїв розподілу
          </p>
        </div>
        <QuickSplitWidget />
      </section>

      {/* 4 Pillars of TripSplit Grid */}
      <section className="max-w-5xl mx-auto px-4">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
            Як TripSplit організовує вашу поїздку
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1.5">
            Від першої ідеї в чаті до ідеального фінансового балансу після повернення
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Pillar 1 */}
          <div className="p-5 rounded-xl card-theme border border-neutral-200 dark:border-neutral-800 shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-accent-light text-accent flex items-center justify-center mb-3.5">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100 mb-1">
              1. Ідеї та напрямки
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              Готові шаблони Карпат, Кракова та Шацьких озер з орієнтовним бюджетом на людину.
            </p>
          </div>

          {/* Pillar 2 */}
          <div className="p-5 rounded-xl card-theme border border-neutral-200 dark:border-neutral-800 shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-accent-light text-accent flex items-center justify-center mb-3.5">
              <Calendar className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100 mb-1">
              2. Маршрут по днях
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              Чіткий розклад локацій, годин, бюджету та відмітки відвіданих місць у реальному часі.
            </p>
          </div>

          {/* Pillar 3 */}
          <div className="p-5 rounded-xl card-theme border border-neutral-200 dark:border-neutral-800 shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-accent-light text-accent flex items-center justify-center mb-3.5">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100 mb-1">
              3. Спільні збори
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              Чек-лист речей із відповідальними. Жодних забутих аптечок чи трьох однакових казанків.
            </p>
          </div>

          {/* Pillar 4 */}
          <div className="p-5 rounded-xl card-theme border border-neutral-200 dark:border-neutral-800 shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-accent-light text-accent flex items-center justify-center mb-3.5">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100 mb-1">
              4. Min-Cash-Flow спліт
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              Чеки у будь-якій валюті та скорочення взаємних переказів до мінімуму транзакцій.
            </p>
          </div>
        </div>
      </section>

      {/* Min-Cash-Flow Graph Visualization */}
      <section className="max-w-4xl mx-auto px-4">
        <div className="card-theme rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 sm:p-8 shadow-sm">
          <div className="text-center max-w-xl mx-auto mb-8">
            <h3 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
              Як теорія графів заощаджує гроші та час
            </h3>
            <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1.5">
              Інтерактивна схема: перемикайте між хаосом і оптимізованим алгоритмом
            </p>
          </div>
          <MinCashFlowGraph />
        </div>
      </section>
    </div>
  );
}
