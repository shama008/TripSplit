import {
  Compass,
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
  LogIn,
  UserCircle2,
  BookOpen,
  Cloud,
  CloudOff,
  RefreshCw,
  HardDrive,
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { Trip } from '../domain/types';
import type { CloudSyncStatus } from '../domain/tripSyncService';
import { Theme } from '../hooks/useTheme';
import { ThemePicker } from './ThemePicker';
import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  trip: Trip;
  trips?: Trip[];
  onOpenTripSwitcher?: () => void;
  theme: Theme;
  onSetTheme: (next: Partial<Theme>) => void;
  onResetDemo?: () => void;
  activeTab: string;
  onTabChange: (tabId: string) => void;
  onOpenExportModal: () => void;
  onOpenParticipantsModal: () => void;
  onOpenCreateTripModal: () => void;
  onOpenShortcutsModal: () => void;
  onOpenCurrencyRatesModal?: () => void;
  onOpenShareTripModal?: () => void;
  onOpenAuthModal?: () => void;
  onOpenUserProfile?: () => void;
  onOpenFriends?: () => void;
  onOpenGuideModal?: () => void;
  syncStatus?: CloudSyncStatus;
  lastSyncedAt?: string | null;
  onSyncNow?: () => void;
}

export function Navbar({
  trip,
  trips,
  onOpenTripSwitcher,
  theme,
  onSetTheme,
  activeTab,
  onTabChange,
  onOpenExportModal,
  onOpenParticipantsModal,
  onOpenCreateTripModal,
  onOpenShortcutsModal,
  onOpenCurrencyRatesModal,
  onOpenShareTripModal,
  onOpenAuthModal,
  onOpenUserProfile,
  onOpenFriends,
  onOpenGuideModal,
  syncStatus = 'local',
  lastSyncedAt,
  onSyncNow,
}: NavbarProps) {
  const { user, signOut } = useAuth();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Закриваємо меню при кліку поза ним
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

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
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Top Bar: Brand, Info & Actions */}
        <div className="flex items-center justify-between gap-2 h-14">
          {/* Brand & Active Trip */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => onTabChange('landing')}
              className="flex items-center gap-2 group text-left shrink-0"
              title="Головна сторінка"
            >
              <div className="w-8 h-8 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 flex items-center justify-center font-black text-sm tracking-wider shadow-sm group-hover:scale-105 transition-transform">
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

            <div className="h-4 w-px bg-neutral-200 dark:border-neutral-800 hidden sm:block shrink-0" />

            {/* Interactive Trip Switcher Trigger */}
            <button
              onClick={onOpenTripSwitcher}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800/80 border border-neutral-200/80 dark:border-neutral-800 transition max-w-[160px] xl:max-w-[200px] min-w-0"
              title="Мої подорожі (M)"
            >
              <Compass className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
              <span className="truncate">{trip.name}</span>
              {trips && trips.length > 1 && (
                <span className="text-[10px] font-mono-num font-bold px-1.5 py-0.2 rounded bg-neutral-200/60 dark:bg-neutral-700/60 text-neutral-600 dark:text-neutral-300 shrink-0">
                  {trips.length}
                </span>
              )}
              <ChevronDown className="w-3 h-3 text-neutral-400 shrink-0" />
            </button>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Create New Trip */}
            <button
              onClick={onOpenCreateTripModal}
              title="Створити нову подорож (T)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold btn-accent transition shadow-sm whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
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

            {/* Interactive Guide */}
            {onOpenGuideModal && (
              <button
                onClick={onOpenGuideModal}
                title="Гід користувача та інструкції"
                className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-800 transition whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 text-accent shrink-0" />
                <span className="hidden 2xl:inline">Інструкції</span>
              </button>
            )}

            {/* Shortcuts Help */}
            <button
              onClick={onOpenShortcutsModal}
              title="Гарячі клавіші (?)"
              className="p-1.5 rounded-lg text-xs text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition flex items-center gap-1"
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span className="hidden lg:inline text-[9px] font-mono-num font-semibold text-neutral-400 border border-neutral-200 dark:border-neutral-800 px-1 rounded">?</span>
            </button>

            {/* Cloud Sync Status Pill */}
            <button
              type="button"
              onClick={onSyncNow}
              disabled={syncStatus === 'syncing'}
              title={
                syncStatus === 'synced'
                  ? `Синхронізовано з Supabase${lastSyncedAt ? ` (${new Date(lastSyncedAt).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })})` : ''}. Натисніть для оновлення.`
                  : syncStatus === 'syncing'
                  ? 'Йде хмарна синхронізація...'
                  : syncStatus === 'offline_error'
                  ? 'Збережено в офлайн-кеші. Натисніть для повторної синхронізації.'
                  : 'Локальний режим браузера. Натисніть для деталей підключення Supabase.'
              }
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-xs font-medium transition-colors ${
                syncStatus === 'synced'
                  ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/40'
                  : syncStatus === 'syncing'
                  ? 'border-sky-200 dark:border-sky-800/70 bg-sky-50/70 dark:bg-sky-950/30 text-sky-700 dark:text-sky-300'
                  : syncStatus === 'offline_error'
                  ? 'border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 hover:bg-amber-100/80 dark:hover:bg-amber-900/40'
                  : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50/80 dark:bg-neutral-900/60 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
              aria-label="Статус хмарної синхронізації"
            >
              {syncStatus === 'syncing' ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : syncStatus === 'synced' ? (
                <Cloud className="w-3.5 h-3.5 shrink-0" />
              ) : syncStatus === 'offline_error' ? (
                <CloudOff className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <HardDrive className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="hidden xl:inline">
                {syncStatus === 'syncing'
                  ? 'Синхронізація...'
                  : syncStatus === 'synced'
                  ? 'Хмара ✓'
                  : syncStatus === 'offline_error'
                  ? 'Офлайн-кеш'
                  : 'Локально'}
              </span>
            </button>

            {/* Theme Picker */}
            <ThemePicker theme={theme} onSetTheme={onSetTheme} />

            {/* Auth: Увійти або аватар */}
            {user ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setIsUserMenuOpen((v) => !v)}
                  title={`${user.fullName} (@${user.username})`}
                  className="flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                >
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0"
                    style={{ backgroundColor: user.avatarColor }}
                  >
                    {user.fullName.charAt(0).toUpperCase()}
                  </div>
                  <span className="hidden sm:inline text-xs font-semibold text-neutral-700 dark:text-neutral-200 max-w-[80px] truncate">
                    @{user.username}
                  </span>
                  <ChevronDown className="w-3 h-3 text-neutral-400" />
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-44 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-xl z-50 overflow-hidden py-1">
                    <button
                      onClick={() => { setIsUserMenuOpen(false); onOpenUserProfile?.(); }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                    >
                      <UserCircle2 className="w-3.5 h-3.5 text-neutral-500" />
                      Мій кабінет
                    </button>
                    <button
                      onClick={() => { setIsUserMenuOpen(false); onOpenFriends?.(); }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                    >
                      <Users className="w-3.5 h-3.5 text-neutral-500" />
                      Друзі
                    </button>
                    <div className="border-t border-neutral-100 dark:border-neutral-800 my-1" />
                    <button
                      onClick={() => { setIsUserMenuOpen(false); void signOut(); }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      Вийти
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={onOpenAuthModal}
                title="Увійти або зареєструватися"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-800 transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Увійти</span>
              </button>
            )}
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
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 font-semibold shadow-sm'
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
