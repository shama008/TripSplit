import { Trip } from '../domain/types';
import {
  Compass,
  ArrowRight,
  Plus,
  Sparkles,
  CheckCircle2,
  Calendar,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { QuickSplitWidget } from './QuickSplitWidget';

interface LandingPageProps {
  trip: Trip;
  onOpenTripWorkspace: () => void;
  onOpenCreateTripModal: () => void;
  onOpenTemplates: () => void;
  onLoadDemoTrip: () => void;
}

export function LandingPage({
  trip,
  onOpenTripWorkspace,
  onOpenCreateTripModal,
  onOpenTemplates,
  onLoadDemoTrip,
}: LandingPageProps) {
  return (
    <div className="space-y-16 py-6 sm:py-10">
      {/* Hero Section */}
      <section className="text-center max-w-3xl mx-auto px-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80 mb-6 shadow-xs">
          <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
          <span>Greedy Min-Cash-Flow Optimization • All-in-One Travel OS</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-black text-zinc-900 dark:text-zinc-50 tracking-tight leading-[1.1] mb-6">
          Подорожуйте разом. <br className="hidden sm:inline" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-emerald-500">
            Рахуйте без стресу.
          </span>
        </h1>

        <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto leading-relaxed mb-8">
          TripSplit закриває повний цикл групових мандрівок: від маршруту по днях та спільних
          зборів спорядження до мультивалютного спліту чеків і зведення 15 хаотичних боргів
          усього до 2–3 прямих оплат.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={onOpenCreateTripModal}
            className="w-full sm:w-auto px-6 py-3.5 rounded-2xl text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-sm hover:shadow-md flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Створити власну подорож</span>
          </button>

          <button
            onClick={() => {
              onLoadDemoTrip();
              onOpenTripWorkspace();
            }}
            className="w-full sm:w-auto px-6 py-3.5 rounded-2xl text-sm font-bold bg-zinc-900 dark:bg-zinc-800 hover:bg-zinc-800 dark:hover:bg-zinc-700 text-white transition flex items-center justify-center gap-2"
          >
            <Compass className="w-4 h-4 text-emerald-400" />
            <span>Відкрити демо: {trip.name}</span>
          </button>

          <button
            onClick={onOpenTemplates}
            className="w-full sm:w-auto px-5 py-3.5 rounded-2xl text-sm font-bold bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition flex items-center justify-center gap-1.5"
          >
            <span>Готові напрямки</span>
            <ArrowRight className="w-4 h-4 text-zinc-400" />
          </button>
        </div>
      </section>

      {/* Active Trip Quick Banner (if active) */}
      <section className="max-w-4xl mx-auto px-4">
        <div className="p-5 sm:p-6 rounded-3xl bg-zinc-900 dark:bg-zinc-900/90 text-white border border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600/30 text-indigo-400 border border-indigo-500/30 flex items-center justify-center font-bold text-lg shrink-0">
              🧭
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-extrabold text-emerald-400 uppercase tracking-wider">
                  Активний робочий простір
                </span>
                <span className="text-zinc-500 text-xs">•</span>
                <span className="text-xs text-zinc-400 font-medium">{trip.destination}</span>
              </div>
              <h3 className="text-lg sm:text-xl font-black text-white mt-0.5">{trip.name}</h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                {trip.participants.length} друзів • {trip.expenses.length} чеків зафіксовано •{' '}
                {trip.itinerary.length} точок маршруту
              </p>
            </div>
          </div>

          <button
            onClick={onOpenTripWorkspace}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-zinc-950 transition flex items-center justify-center gap-1.5 shrink-0 shadow-sm"
          >
            <span>Перейти до поїздки</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Interactive Split Sandbox Widget */}
      <section className="max-w-4xl mx-auto px-4">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
            Спробуйте живий калькулятор спліту
          </h2>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Банківська точність без втрати копійок для 4 різних сценаріїв розподілу
          </p>
        </div>
        <QuickSplitWidget />
      </section>

      {/* 4 Pillars of TripSplit Grid */}
      <section className="max-w-5xl mx-auto px-4">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
            Як TripSplit організовує вашу поїздку
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1.5">
            Від першої ідеї в чаті до ідеального фінансового балансу після повернення
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Pillar 1 */}
          <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center mb-3.5">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 mb-1">
              1. Ідеї та напрямки
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Готові шаблони Карпат, Кракова та Шацьких озер з орієнтовним бюджетом на людину.
            </p>
          </div>

          {/* Pillar 2 */}
          <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-3.5">
              <Calendar className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 mb-1">
              2. Маршрут по днях
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Чіткий розклад локацій, годин, бюджету та відмітки відвіданих місць у реальному часі.
            </p>
          </div>

          {/* Pillar 3 */}
          <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3.5">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 mb-1">
              3. Спільні збори
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Чек-лист речей із відповідальними. Жодних забутих аптечок чи трьох однакових казанків.
            </p>
          </div>

          {/* Pillar 4 */}
          <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3.5">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 mb-1">
              4. Min-Cash-Flow спліт
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Чеки у будь-якій валюті та скорочення взаємних переказів до мінімуму транзакцій.
            </p>
          </div>
        </div>
      </section>

      {/* Before vs After Debt Simplification Science Block */}
      <section className="max-w-4xl mx-auto px-4">
        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200/90 dark:border-zinc-800 p-6 sm:p-8 shadow-xs">
          <div className="text-center max-w-xl mx-auto mb-8">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Науково-інженерна основа
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight mt-1">
              Як теорія графів заощаджує гроші та час
            </h3>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1.5">
              Порівняння звичайного розподілу боргів проти жадібного алгоритму Min-Cash-Flow:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Without optimization */}
            <div className="p-5 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/40">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wide">
                  Без алгоритму (Звичайний хаос)
                </span>
                <span className="text-xs font-black text-rose-600">12 переказів</span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed mb-3">
                Кожен намагається розрахуватися з кожним за кожен окремий чек:
              </p>
              <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 space-y-1 bg-white/70 dark:bg-zinc-900/60 p-3 rounded-xl border border-rose-100 dark:border-rose-900/30">
                <div>• Саша ➔ переказує 120 ₴ ➔ Андрію</div>
                <div>• Андрій ➔ переказує 80 ₴ ➔ Юлі</div>
                <div>• Юля ➔ переказує 150 ₴ ➔ Саші</div>
                <div>• Максим ➔ переказує 300 ₴ ➔ Андрію</div>
                <div className="text-rose-500 font-bold">+ ще 8 дрібних переказів із комісіями!</div>
              </div>
            </div>

            {/* With Min-Cash-Flow */}
            <div className="p-5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide">
                  З алгоритмом Min-Cash-Flow
                </span>
                <span className="text-xs font-black text-emerald-600">Всього 2 перекази</span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed mb-3">
                Система обчислює чисті сальдо кожного учасника та зводить розрахунки:
              </p>
              <div className="text-[11px] font-mono text-zinc-700 dark:text-zinc-300 space-y-1 bg-white/70 dark:bg-zinc-900/60 p-3 rounded-xl border border-emerald-200 dark:border-emerald-800/40">
                <div className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Саша ➔ 600.00 ₴ ➔ Андрію</span>
                </div>
                <div className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Юля ➔ 340.00 ₴ ➔ Максиму</span>
                </div>
                <div className="text-emerald-600 dark:text-emerald-400 font-bold text-[11px] pt-1 border-t border-emerald-200 dark:border-emerald-800/30">
                  Всі борги закриті на 100%! Зекономлено комісії банків.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

