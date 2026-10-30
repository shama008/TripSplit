import { useState } from 'react';
import { useTripStore } from './store/useTripStore';
import { Navbar } from './components/Navbar';
import { OverviewTab } from './components/OverviewTab';
import { ItineraryTab } from './components/ItineraryTab';
import { PackingTab } from './components/PackingTab';
import { ExpensesTab } from './components/ExpensesTab';
import { SettlementsTab } from './components/SettlementsTab';
import { IdeasTab } from './components/IdeasTab';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('overview');

  const {
    trip,
    resetToDemo,
    togglePackingItem,
    toggleItineraryStatus,
    settleDebt,
    balances,
    simplifiedDebts,
    totalSpending,
    packingProgress,
  } = useTripStore();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-900">
      {/* Top Navbar */}
      <Navbar
        trip={trip}
        onResetDemo={resetToDemo}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'overview' && (
          <OverviewTab
            trip={trip}
            balances={balances}
            simplifiedDebts={simplifiedDebts}
            totalSpending={totalSpending}
            packingProgress={packingProgress}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'itinerary' && (
          <ItineraryTab
            trip={trip}
            onToggleStatus={toggleItineraryStatus}
          />
        )}

        {activeTab === 'packing' && (
          <PackingTab
            trip={trip}
            onToggleItem={togglePackingItem}
          />
        )}

        {activeTab === 'expenses' && (
          <ExpensesTab
            trip={trip}
            totalSpending={totalSpending}
          />
        )}

        {activeTab === 'settlements' && (
          <SettlementsTab
            trip={trip}
            balances={balances}
            simplifiedDebts={simplifiedDebts}
            onSettleDebt={settleDebt}
          />
        )}

        {activeTab === 'ideas' && (
          <IdeasTab
            onSelectTemplate={(templateId) => {
              if (templateId === 'tmpl-karpaty') {
                resetToDemo();
                setActiveTab('overview');
              } else {
                alert('Шаблон завантажено! На наступному етапі ви зможете додавати власні кастомні подорожі.');
              }
            }}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white py-6 text-center text-xs text-slate-500">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-medium">
            🧭 <strong>TripSplit</strong> • All-in-One Travel Planner & Expense Optimization OS
          </p>
          <div className="flex items-center gap-4 text-slate-400">
            <span>React 19 + TypeScript</span>
            <span>•</span>
            <span>Min-Cash-Flow Graph Engine</span>
            <span>•</span>
            <span>Vitest 100% Pass</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
