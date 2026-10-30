import { Compass, RotateCcw, MapPin, Calendar, Sparkles, FileText, Users } from 'lucide-react';
import { Trip } from '../domain/types';

interface NavbarProps {
  trip: Trip;
  onResetDemo: () => void;
  activeTab: string;
  onTabChange: (tabId: string) => void;
  onOpenExportModal: () => void;
  onOpenParticipantsModal: () => void;
}

export function Navbar({
  trip,
  onResetDemo,
  activeTab,
  onTabChange,
  onOpenExportModal,
  onOpenParticipantsModal,
}: NavbarProps) {
  const tabs = [
    { id: 'overview', label: 'Головна', icon: '🌟' },
    { id: 'itinerary', label: 'Маршрут', icon: '📅' },
    { id: 'packing', label: 'Що взяти', icon: '🎒' },
    { id: 'expenses', label: 'Витрати', icon: '💸' },
    { id: 'settlements', label: 'Борги & Спліт', icon: '🔄' },
    { id: 'ideas', label: 'Куди поїхати?', icon: '💡' },
  ];

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between py-3">
          {/* Logo & Trip Title */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-indigo-200 shadow-md">
              <Compass className="w-5 h-5 animate-spin-slow" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-slate-900 tracking-tight text-lg">TripSplit</span>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Sparkles className="w-3 h-3" />
                  Travel OS
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                <span className="flex items-center gap-1 text-slate-700 font-semibold truncate max-w-[180px] sm:max-w-none">
                  <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                  {trip.name}
                </span>
                <span className="hidden md:inline">•</span>
                <span className="hidden md:flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  {trip.startDate} — {trip.endDate}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenParticipantsModal}
              title="Редагувати імена або додати друзів"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200/80 transition"
            >
              <Users className="w-3.5 h-3.5 text-indigo-600" />
              <span>Друзі ({trip.participants.length})</span>
            </button>

            <button
              onClick={onOpenExportModal}
              title="Переглянути та експортувати офіційний звіт подорожі"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 transition"
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Звіт</span>
            </button>

            <button
              onClick={onResetDemo}
              title="Перезавантажити демо-подорож Карпати"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Скинути</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <nav className="flex space-x-1 sm:space-x-2 overflow-x-auto py-1 scrollbar-none border-t border-slate-100">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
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
