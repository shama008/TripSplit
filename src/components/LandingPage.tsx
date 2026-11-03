import { Trip } from '../domain/types';
import {
  Compass,
  ArrowRight,
  Plus,
  Calendar,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { QuickSplitWidget } from './QuickSplitWidget';
import { MinCashFlowGraph } from './MinCashFlowGraph';
import { TravelGlobe } from './TravelGlobe';

interface LandingPageProps {
  trip: Trip;
  tripsCount?: number;
  onOpenTripWorkspace: () => void;
  onOpenCreateTripModal: () => void;
  onOpenTemplates: () => void;
  onLoadDemoTrip: () => void;
  onOpenTripSwitcher?: () => void;
}

export function LandingPage({
  trip,
  tripsCount,
  onOpenTripWorkspace,
  onOpenCreateTripModal,
  onOpenTemplates,
  onLoadDemoTrip,
  onOpenTripSwitcher,
}: LandingPageProps) {
  const isDemo = trip.id === 'demo-karpaty';

  return (
    <div className="relative min-h-screen space-y-16 pt-8 pb-16 sm:pt-14 sm:pb-20">
      {/* 3D Realistic Earth & Orbiting Elements Background (Persistent on Scroll) */}
      <TravelGlobe />

      {/* Hero Section */}
      <section className="relative z-10 text-center max-w-3xl mx-auto px-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border border-neutral-200/80 dark:border-neutral-800 text-[11px] font-semibold text-neutral-600 dark:text-neutral-300 mb-6 shadow-xs">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>3D Планета Земля активна • Гортайте сторінку вниз</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-bold text-neutral-900 dark:text-neutral-50 tracking-tight leading-[1.15] mb-6">
          Подорожуйте разом. <br className="hidden sm:inline" />
          <span className="text-accent">
            Рахуйте без стресу.
          </span>
        </h1>

        <p className="text-base sm:text-lg text-neutral-600 dark:text-neutral-300 max-w-2xl mx-auto leading-relaxed mb-8 backdrop-blur-xs">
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
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl text-sm font-semibold bg-neutral-900/90 dark:bg-neutral-800/90 hover:bg-neutral-800 text-white backdrop-blur-md transition flex items-center justify-center gap-2 shadow-sm"
          >
            <Compass className="w-4 h-4 text-emerald-400" />
            <span>
              {isDemo
                ? 'Відкрити демо-тур: Карпати'
                : `Відкрити поїздку: ${trip.name.length > 28 ? trip.name.slice(0, 28) + '…' : trip.name}`}
            </span>
          </button>

          <button
            onClick={onOpenTemplates}
            className="w-full sm:w-auto px-5 py-3.5 rounded-xl text-sm font-semibold bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition flex items-center justify-center gap-1.5 shadow-xs"
          >
            <span>Готові напрямки</span>
            <ArrowRight className="w-4 h-4 text-neutral-400" />
          </button>
        </div>
      </section>

      {/* Active Trip Quick Banner (if active) */}
      <section className="relative z-10 max-w-4xl mx-auto px-4">
        <div className="p-5 sm:p-6 rounded-xl card-theme bg-white/85 dark:bg-neutral-900/85 backdrop-blur-md border border-neutral-200 dark:border-neutral-800 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 text-white shadow-xs"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Compass className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-accent uppercase tracking-wider">
                  Активний робочий простір
                </span>
                <span className="text-neutral-500 text-xs">•</span>
                <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">{trip.destination}</span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-neutral-100 mt-0.5">{trip.name}</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                {trip.participants.length} друзів • {trip.expenses.length} чеків зафіксовано •{' '}
                {trip.itinerary.length} точок маршруту
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
            {onOpenTripSwitcher && (
              <button
                onClick={onOpenTripSwitcher}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition flex items-center justify-center gap-1.5 shrink-0"
              >
                <Compass className="w-3.5 h-3.5 text-neutral-400" />
                <span>Мої подорожі ({tripsCount || 1})</span>
              </button>
            )}
            <button
              onClick={onOpenTripWorkspace}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold btn-accent transition flex items-center justify-center gap-1.5 shrink-0 shadow-xs"
            >
              <span>Перейти до поїздки</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Interactive Split Sandbox Widget */}
      <section className="relative z-10 max-w-4xl mx-auto px-4">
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
      <section className="relative z-10 max-w-5xl mx-auto px-4">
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
          <div className="p-5 rounded-xl card-theme border border-neutral-200 dark:border-neutral-800 shadow-xs">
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
          <div className="p-5 rounded-xl card-theme border border-neutral-200 dark:border-neutral-800 shadow-xs">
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
          <div className="p-5 rounded-xl card-theme border border-neutral-200 dark:border-neutral-800 shadow-xs">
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
          <div className="p-5 rounded-xl card-theme border border-neutral-200 dark:border-neutral-800 shadow-xs">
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
      <section className="relative z-10 max-w-4xl mx-auto px-4">
        <div className="card-theme rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 sm:p-8 shadow-xs">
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
