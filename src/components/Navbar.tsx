import {
  Compass,
  RotateCcw,
  MapPin,
  Calendar,
  FileText,
  Users,
  Plus,
  Keyboard,
} from 'lucide-react';
import { Trip } from '../domain/types';
import { Theme } from '../hooks/useTheme';
import { ThemePicker } from './ThemePicker';

interface NavbarProps {
  trip: Trip;
  theme: Theme;
  onSetTheme: (next: Partial<Theme>) => void;
  onResetDemo: () => void;
  activeTab: string;
  onTabChange: (tabId: string) => void;
  onOpenExportModal: () => void;
  onOpenParticipantsModal: () => void;
  onOpenCreateTripModal: () => void;
  onOpenShortcutsModal: () => void;
}

export function Navbar({
  trip,
  theme,
  onSetTheme,
  onResetDemo,
  activeTab,
  onTabChange,
  onOpenExportModal,
  onOpenParticipantsModal,
  onOpenCreateTripModal,
  onOpenShortcutsModal,
}: NavbarProps) {
  const tabs = [
    { id: 'landing', label: 'Головна', icon: '🏠' },
    { id: 'overview', label: 'Огляд', icon: '🧭' },
    { id: 'itinerary', label: 'Маршрут', icon: '📅' },
    { id: 'packing', label: 'Що взяти', icon: '🎒' },
    { id: 'expenses', label: 'Витрати', icon: '💸' },
    { id: 'kitty', label: 'Спільна каса', icon: '🏦' },
    { id: 'settlements', label: 'Борги & Спліт', icon: '🔄' },
    { id: 'ideas', label: 'Напрямки', icon: '💡' },
  ];

  return (
    <header className="card-theme border-b border-zinc-200/80 dark:border-zinc-800/80 border-t-2 border-t-[var(--accent)] sticky top-0 z-40 shadow-xs transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between py-3">
          {/* Logo & Trip Title */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => onTabChange('landing')}
              className="w-10 h-10 rounded-xl btn-accent flex items-center justify-center font-bold shadow-xs hover:scale-105 transition"
              title="На головну сторінку"
            >
              <Compass className="w-5 h-5 text-white" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span
                  onClick={() => onTabChange('landing')}
                  className="font-black text-zinc-900 dark:text-zinc-100 tracking-tight text-lg cursor-pointer hover:text-accent transition"
                >
                  TripSplit
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-accent-light text-accent border border-accent">
                  Travel OS
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                <span className="flex items-center gap-1 text-zinc-800 dark:text-zinc-200 font-semibold truncate max-w-[160px] sm:max-w-none">
                  <MapPin className="w-3.5 h-3.5 text-accent" />
                  {trip.name}
                </span>
                <span className="hidden md:inline">•</span>
                <span className="hidden md:flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-zinc-400" />
                  {trip.startDate} — {trip.endDate}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Create New Trip */}
            <button
              onClick={onOpenCreateTripModal}
              title="Створити нову подорож з нуля"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold btn-accent-pill transition shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Нова поїздка</span>
            </button>

            {/* Participants */}
            <button
              onClick={onOpenParticipantsModal}
              title="Редагувати імена або додати друзів"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-zinc-200/80 dark:border-zinc-700 transition"
            >
              <Users className="w-3.5 h-3.5 text-indigo-500" />
              <span className="hidden md:inline">Друзі</span> ({trip.participants.length})
            </button>

            {/* Report */}
            <button
              onClick={onOpenExportModal}
              title="Переглянути офіційний звіт подорожі"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-zinc-200/80 dark:border-zinc-700 transition"
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Звіт</span>
            </button>

            {/* Reset Demo */}
            <button
              onClick={onResetDemo}
              title="Скинути до демо-подорожі Карпати"
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 bg-transparent hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            {/* Shortcuts Help */}
            <button
              onClick={onOpenShortcutsModal}
              title="Гарячі клавіші (натисніть ?)"
              className="p-1.5 sm:px-2 sm:py-1.5 rounded-xl text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 bg-transparent hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center gap-1"
            >
              <Keyboard className="w-3.5 h-3.5 text-zinc-500" />
              <span className="hidden lg:inline text-[9px] font-mono font-bold text-zinc-400 border border-zinc-200 dark:border-zinc-700 px-1 rounded">?</span>
            </button>

            {/* Theme Picker */}
            <ThemePicker theme={theme} onSetTheme={onSetTheme} />
          </div>
        </div>

        {/* Tab Navigation */}
        <nav className="flex space-x-1 sm:space-x-1.5 overflow-x-auto py-1 scrollbar-none border-t border-zinc-100 dark:border-zinc-800/80">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  isActive
                    ? 'tab-accent-active shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
