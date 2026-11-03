import {
  Compass,
  RotateCcw,

  FileText,
  Users,
  Plus,
  Keyboard,
  Home,
  Map,
  CheckSquare,
  Receipt,
  PiggyBank,
  ArrowLeftRight,
  Sparkles,
  ChevronDown,
  Coins,
  Share2,
  Lock,
} from 'lucide-react';
import { Trip } from '../domain/types';
import { Theme } from '../hooks/useTheme';
import { ThemePicker } from './ThemePicker';

interface NavbarProps {
  trip: Trip;
  trips?: Trip[];
  onOpenTripSwitcher?: () => void;
  theme: Theme;
  onSetTheme: (next: Partial<Theme>) => void;
  onResetDemo: () => void;
  activeTab: string;
  onTabChange: (tabId: string) => void;
  onOpenExportModal: () => void;
  onOpenParticipantsModal: () => void;
  onOpenCreateTripModal: () => void;
  onOpenShortcutsModal: () => void;
  onOpenCurrencyRatesModal?: () => void;
  onOpenShareTripModal?: () => void;
}

export function Navbar({
  trip,
  trips,
  onOpenTripSwitcher,
  theme,
  onSetTheme,
  onResetDemo,
  activeTab,
  onTabChange,
  onOpenExportModal,
  onOpenParticipantsModal,
  onOpenCreateTripModal,
  onOpenShortcutsModal,
  onOpenCurrencyRatesModal,
  onOpenShareTripModal,
}: NavbarProps) {
  const tabs = [
    { id: 'landing', label: 'Головна', icon: Home },
    { id: 'overview', label: 'Огляд', icon: Compass },
    { id: 'itinerary', label: 'Маршрут & Мапа', icon: Map },
    { id: 'packing', label: 'Речі', icon: CheckSquare },
    { id: 'vault', label: 'Сейф & Квитки', icon: Lock },
    { id: 'expenses', label: 'Витрати', icon: Receipt },
    { id: 'kitty', label: 'Спільна каса', icon: PiggyBank },
    { id: 'settlements', label: 'Борги & Спліт', icon: ArrowLeftRight },
    { id: 'ideas', label: 'Напрямки', icon: Sparkles },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-[#0a0b0e]/90 backdrop-blur-md border-b border-neutral-200/80 dark:border-neutral-800 transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Top Bar: Brand, Info & Actions */}
        <div className="flex items-center justify-between h-14">
          {/* Brand & Active Trip */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => onTabChange('landing')}
              className="flex items-center gap-2 group text-left"
              title="Головна сторінка"
            >
              <div className="w-8 h-8 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 flex items-center justify-center font-black text-sm tracking-wider shadow-xs group-hover:scale-105 transition-transform">
                TS
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-neutral-900 dark:text-neutral-100 text-sm tracking-tight">
                    TripSplit
                  </span>
                  <span className="text-[10px] font-semibold tracking-wider uppercase text-neutral-400 dark:text-neutral-500 font-mono-num">
                    OS
                  </span>
                </div>
              </div>
            </button>

            <div className="h-4 w-px bg-neutral-200 dark:border-neutral-800 hidden sm:block" />

            {/* Interactive Trip Switcher Trigger */}
            <button
              onClick={onOpenTripSwitcher}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800/80 border border-neutral-200/80 dark:border-neutral-800 transition max-w-[220px]"
              title="Мої подорожі (M)"
            >
              <Compass className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
              <span className="truncate">{trip.name}</span>
              {trips && trips.length > 1 && (
                <span className="text-[10px] font-mono-num font-bold px-1.5 py-0.2 rounded bg-neutral-200/60 dark:bg-neutral-700/60 text-neutral-600 dark:text-neutral-300">
                  {trips.length}
                </span>
              )}
              <ChevronDown className="w-3 h-3 text-neutral-400 shrink-0" />
            </button>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Create New Trip */}
            <button
              onClick={onOpenCreateTripModal}
              title="Створити нову подорож (T)"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold btn-accent transition shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Нова поїздка</span>
            </button>

            {/* Participants */}
            <button
              onClick={onOpenParticipantsModal}
              title="Керувати друзями (P)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-800 transition"
            >
              <Users className="w-3.5 h-3.5 text-neutral-500" />
              <span className="font-mono-num text-[11px]">{trip.participants.length}</span>
            </button>

            {/* Currency Rates */}
            {onOpenCurrencyRatesModal && (
              <button
                onClick={onOpenCurrencyRatesModal}
                title={`Курси валют подорожі (Базова: ${trip.baseCurrency})`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-800 transition"
              >
                <Coins className="w-3.5 h-3.5 text-neutral-500" />
                <span className="font-mono-num text-[11px] font-bold">{trip.baseCurrency}</span>
              </button>
            )}

            {/* Report */}
            <button
              onClick={onOpenExportModal}
              title="Звіт подорожі (R)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-800 transition"
            >
              <FileText className="w-3.5 h-3.5 text-neutral-500" />
              <span className="hidden md:inline">Звіт</span>
            </button>

            {/* Share Trip (Link & QR) */}
            {onOpenShareTripModal && (
              <button
                onClick={onOpenShareTripModal}
                title="Поділитися поїздкою (QR-код та посилання)"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-800 transition"
              >
                <Share2 className="w-3.5 h-3.5 text-accent" />
                <span className="hidden md:inline">Поділитися</span>
              </button>
            )}

            {/* Reset Demo */}
            <button
              onClick={onResetDemo}
              title="Скинути до демо-подорожі Карпати"
              className="p-1.5 rounded-lg text-xs text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            {/* Shortcuts Help */}
            <button
              onClick={onOpenShortcutsModal}
              title="Гарячі клавіші (?)"
              className="p-1.5 rounded-lg text-xs text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition flex items-center gap-1"
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span className="hidden lg:inline text-[9px] font-mono-num font-semibold text-neutral-400 border border-neutral-200 dark:border-neutral-800 px-1 rounded">?</span>
            </button>

            {/* Theme Picker */}
            <ThemePicker theme={theme} onSetTheme={onSetTheme} />
          </div>
        </div>

        {/* Tab Navigation (Linear Style) */}
        <nav className="flex space-x-1 overflow-x-auto py-1 scrollbar-none border-t border-neutral-100 dark:border-neutral-800">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 font-semibold shadow-2xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-inherit' : 'text-neutral-400 dark:text-neutral-500'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
