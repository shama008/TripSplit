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

  const handleOpenTrip = () => {
    if (isDemo) {
      onLoadDemoTrip();
    }
    onOpenTripWorkspace();
  };

  return (
    <div className="space-y-20 pt-10 pb-20 sm:pt-16 sm:pb-24">
      {/* Hero Section — Focused & Clear */}
      <section className="text-center max-w-2xl mx-auto px-4">
        <h1 className="text-4xl sm:text-6xl font-bold text-neutral-900 dark:text-neutral-50 tracking-tight leading-[1.12] mb-5">
          Подорожуйте разом. <br />
          <span className="text-accent">Рахуйте без стресу.</span>
        </h1>

        <p className="text-base sm:text-lg text-neutral-600 dark:text-neutral-400 max-w-xl mx-auto leading-relaxed mb-8">
          Усе для групової поїздки в одному місці: маршрут, спільні речі, чеки у різних валютах і
          простий розрахунок, хто кому скільки винен.
        </p>

        {/* Primary 2-button CTA */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleOpenTrip}
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl text-sm font-semibold btn-accent transition shadow-sm inline-flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <span>{isDemo ? 'Відкрити демо-поїздку' : 'Відкрити поїздку'}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenCreateTripModal}
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl text-sm font-semibold bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition inline-flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Створити нову</span>
          </button>
        </div>

        {/* Quiet Active Trip & Quick Links Strip */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-neutral-500 dark:text-neutral-400">
          {onOpenTripSwitcher && (
            <button
              type="button"
              onClick={onOpenTripSwitcher}
              className="inline-flex items-center gap-1.5 hover:text-neutral-900 dark:hover:text-neutral-100 transition"
            >
              <Compass className="w-3.5 h-3.5 text-accent" />
              <span>
                Активна: <strong className="text-neutral-800 dark:text-neutral-200">{trip.name}</strong> ({tripsCount || 1})
              </span>
            </button>
          )}
          <span className="text-neutral-300 dark:text-neutral-700 hidden sm:inline">•</span>
          <button
            type="button"
            onClick={onOpenTemplates}
            className="hover:text-neutral-900 dark:hover:text-neutral-100 transition"
          >
            Готові ідеї маршрутів
          </button>
          {onOpenGuideModal && (
            <>
              <span className="text-neutral-300 dark:text-neutral-700 hidden sm:inline">•</span>
              <button
                type="button"
                onClick={onOpenGuideModal}
                className="inline-flex items-center gap-1 hover:text-neutral-900 dark:hover:text-neutral-100 transition"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Як це працює</span>
              </button>
            </>
          )}
        </div>
      </section>

      {/* 4 Simple Steps */}
      <section className="max-w-5xl mx-auto px-4">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
            Усе для поїздки в 4 простих кроки
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl card-theme border border-neutral-200 dark:border-neutral-800">
            <div className="w-9 h-9 rounded-lg bg-accent-light text-accent flex items-center justify-center mb-3">
              <Compass className="w-4 h-4" />
            </div>
            <h3 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100 mb-1">
              1. Створіть поїздку
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              Додайте друзів, дати й валюту — або оберіть готовий шаблон Карпат чи Європи.
            </p>
          </div>

          <div className="p-5 rounded-xl card-theme border border-neutral-200 dark:border-neutral-800">
            <div className="w-9 h-9 rounded-lg bg-accent-light text-accent flex items-center justify-center mb-3">
              <Calendar className="w-4 h-4" />
            </div>
            <h3 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100 mb-1">
              2. Сплануйте маршрут
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              Точки по днях на живій мапі, список спільних речей та сейф із квитками й Wi-Fi.
            </p>
          </div>

          <div className="p-5 rounded-xl card-theme border border-neutral-200 dark:border-neutral-800">
            <div className="w-9 h-9 rounded-lg bg-accent-light text-accent flex items-center justify-center mb-3">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h3 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100 mb-1">
              3. Записуйте чеки
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              Діліть витрати порівну, у відсотках або за днями — у гривнях, євро чи злотих.
            </p>
          </div>

          <div className="p-5 rounded-xl card-theme border border-neutral-200 dark:border-neutral-800">
            <div className="w-9 h-9 rounded-lg bg-accent-light text-accent flex items-center justify-center mb-3">
              <Zap className="w-4 h-4" />
            </div>
            <h3 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100 mb-1">
              4. Розрахуйтесь за клік
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              Мінімум переказів (Min-Cash-Flow), QR-код та швидкий перехід у Monobank.
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Split Sandbox Widget */}
      <section className="max-w-4xl mx-auto px-4">
        <div className="text-center mb-6">
          <h2 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
            Спробуйте розділити чек прямо зараз
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Точний розподіл до копійки без жодних таблиць
          </p>
        </div>
        <QuickSplitWidget />
      </section>

      {/* Min-Cash-Flow Graph Visualization */}
      <section className="max-w-4xl mx-auto px-4">
        <div className="card-theme rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 sm:p-8 shadow-sm">
          <div className="text-center max-w-xl mx-auto mb-6">
            <h3 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
              Менше переказів — менше плутанини
            </h3>
            <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
              Порівняйте звичайні перекази між друзями та оптимізований розрахунок
            </p>
          </div>
          <MinCashFlowGraph />
        </div>
      </section>
    </div>
  );
}
