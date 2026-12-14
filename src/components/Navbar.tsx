import {
  Compass,
  FileText,
  Users,
  Plus,
  Keyboard,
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
  MoreHorizontal,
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
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setIsMoreMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const tabs = [
    { id: 'overview', label: 'Огляд', icon: Compass },
    { id: 'expenses', label: 'Витрати', icon: Receipt },
    { id: 'settlements', label: 'Розрахунки', icon: ArrowLeftRight },
    { id: 'itinerary', label: 'Маршрут', icon: Map },
    { id: 'packing', label: 'Речі', icon: CheckSquare },
    { id: 'vault', label: 'Сейф', icon: Lock },
    { id: 'kitty', label: 'Каса', icon: PiggyBank },
    { id: 'ideas', label: 'Ідеї', icon: Sparkles },
  ];

  const syncLabel =
    syncStatus === 'syncing'
      ? 'Синхронізація...'
      : syncStatus === 'synced'
      ? `Хмара ✓${lastSyncedAt ? ` (${new Date(lastSyncedAt).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })})` : ''}`
      : syncStatus === 'offline_error'
      ? 'Офлайн-кеш (повторити)'
      : 'Локальний режим';

  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-[#0a0b0e]/90 backdrop-blur-md border-b border-neutral-200/80 dark:border-neutral-800 transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Top Bar: Clean & Minimal */}
        <div className="flex items-center justify-between gap-3 h-14">
          {/* Left: Brand & Active Trip Switcher */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onTabChange('landing')}
              className="flex items-center gap-2 group text-left shrink-0"
              title="На головну"
            >
              <div className="w-8 h-8 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 flex items-center justify-center font-black text-sm tracking-wider shadow-sm group-hover:scale-105 transition-transform">
                TS
              </div>
              <span className="font-bold text-neutral-900 dark:text-neutral-100 text-sm tracking-tight">
                TripSplit
              </span>
            </button>

            {activeTab !== 'landing' && (
              <>
                <div className="h-4 w-px bg-neutral-200 dark:bg-neutral-800 hidden sm:block shrink-0" />
                <button
                  type="button"
                  onClick={onOpenTripSwitcher}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800/80 border border-neutral-200/80 dark:border-neutral-800 transition max-w-[180px] sm:max-w-[240px] min-w-0"
                  title="Перемкнути поїздку (M)"
                >
                  <Compass className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                  <span className="truncate">{trip.name}</span>
                  {trips && trips.length > 1 && (
                    <span className="text-[10px] font-mono-num font-bold px-1.5 rounded bg-neutral-200/60 dark:bg-neutral-700/60 text-neutral-600 dark:text-neutral-300 shrink-0">
                      {trips.length}
                    </span>
                  )}
                  <ChevronDown className="w-3 h-3 text-neutral-400 shrink-0" />
                </button>
              </>
            )}
          </div>

          {/* Right: Focused Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Primary Action */}
            <button
              type="button"
              onClick={onOpenCreateTripModal}
              title="Створити нову подорож (T)"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold btn-accent transition shadow-sm whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Нова поїздка</span>
            </button>

            {/* Quick Report / Passport (visible inside workspace) */}
            {activeTab !== 'landing' && (
              <button
                type="button"
                onClick={onOpenExportModal}
                title="Паспорт і звіт подорожі (R)"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-800 transition whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                <span className="hidden md:inline">Звіт</span>
              </button>
            )}

            {/* More Tools Dropdown (Participants, Share, Currencies, Guide, Sync, Shortcuts) */}
            <div className="relative" ref={moreMenuRef}>
              <button
                type="button"
                onClick={() => setIsMoreMenuOpen((v) => !v)}
                aria-label="Додаткові інструменти"
                title="Інструменти поїздки"
                className="relative inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-800 transition"
              >
                <MoreHorizontal className="w-4 h-4 text-neutral-500" />
                <span className="hidden lg:inline">Ще</span>
                {syncStatus === 'synced' && (
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-emerald-500"
                    title="Синхронізовано з хмарою"
                  />
                )}
                {syncStatus === 'syncing' && (
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse"
                    title="Синхронізація..."
                  />
                )}
                {syncStatus === 'offline_error' && (
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-amber-500"
                    title="Офлайн-кеш"
                  />
                )}
              </button>

              {isMoreMenuOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-60 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-xl z-50 overflow-hidden py-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreMenuOpen(false);
                      onOpenParticipantsModal();
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                  >
                    <span className="flex items-center gap-2.5">
                      <Users className="w-3.5 h-3.5 text-neutral-500" />
                      Учасники ({trip.participants.length})
                    </span>
                    <kbd className="text-[10px] font-mono text-neutral-400">P</kbd>
                  </button>

                  {onOpenShareTripModal && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        onOpenShareTripModal();
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                    >
                      <span className="flex items-center gap-2.5">
                        <Share2 className="w-3.5 h-3.5 text-accent" />
                        Поділитися / QR-код
                      </span>
                    </button>
                  )}

                  {onOpenCurrencyRatesModal && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        onOpenCurrencyRatesModal();
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                    >
                      <span className="flex items-center gap-2.5">
                        <Coins className="w-3.5 h-3.5 text-neutral-500" />
                        Курси валют ({trip.baseCurrency})
                      </span>
                      <kbd className="text-[10px] font-mono text-neutral-400">C</kbd>
                    </button>
                  )}

                  <div className="border-t border-neutral-100 dark:border-neutral-800 my-1" />

                  {onOpenGuideModal && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        onOpenGuideModal();
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                    >
                      <span className="flex items-center gap-2.5">
                        <BookOpen className="w-3.5 h-3.5 text-neutral-500" />
                        Як користуватись
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreMenuOpen(false);
                      onOpenShortcutsModal();
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                  >
                    <span className="flex items-center gap-2.5">
                      <Keyboard className="w-3.5 h-3.5 text-neutral-500" />
                      Гарячі клавіші
                    </span>
                    <kbd className="text-[10px] font-mono text-neutral-400">?</kbd>
                  </button>

                  {onSyncNow && (
                    <>
                      <div className="border-t border-neutral-100 dark:border-neutral-800 my-1" />
                      <button
                        type="button"
                        disabled={syncStatus === 'syncing'}
                        onClick={() => {
                          setIsMoreMenuOpen(false);
                          onSyncNow();
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                      >
                        {syncStatus === 'syncing' ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-500 shrink-0" />
                        ) : syncStatus === 'synced' ? (
                          <Cloud className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        ) : syncStatus === 'offline_error' ? (
                          <CloudOff className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        ) : (
                          <HardDrive className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                        )}
                        <span className="truncate">{syncLabel}</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Theme Picker */}
            <ThemePicker theme={theme} onSetTheme={onSetTheme} />

            {/* Auth: Login or Profile */}
            {user ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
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
                  <span className="hidden sm:inline text-xs font-semibold text-neutral-700 dark:text-neutral-200 max-w-[90px] truncate">
                    @{user.username}
                  </span>
                  <ChevronDown className="w-3 h-3 text-neutral-400" />
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-48 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-xl z-50 overflow-hidden py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onOpenUserProfile?.();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                    >
                      <UserCircle2 className="w-3.5 h-3.5 text-neutral-500" />
                      Мій кабінет
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onOpenFriends?.();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                    >
                      <Users className="w-3.5 h-3.5 text-neutral-500" />
                      Друзі
                    </button>
                    <div className="border-t border-neutral-100 dark:border-neutral-800 my-1" />
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        void signOut();
                      }}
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
                type="button"
                onClick={onOpenAuthModal}
                title="Увійти або зареєструватися"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-800 transition whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Увійти</span>
              </button>
            )}
          </div>
        </div>

        {/* Workspace Tab Bar (hidden on Landing Page so the home screen stays pure and focused) */}
        {activeTab !== 'landing' && (
          <nav className="flex items-center gap-1 overflow-x-auto py-1.5 scrollbar-none border-t border-neutral-100 dark:border-neutral-800/80">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  type="button"
                  key={tab.id}
                  onClick={() => onTabChange(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 font-semibold shadow-sm'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800/60'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${
                      isActive ? 'text-inherit' : 'text-neutral-400 dark:text-neutral-500'
                    }`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}
