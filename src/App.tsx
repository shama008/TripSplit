import { useState } from 'react';
import { useTripStore } from './store/useTripStore';
import { Navbar } from './components/Navbar';
import { OverviewTab } from './components/OverviewTab';
import { ItineraryTab } from './components/ItineraryTab';
import { PackingTab } from './components/PackingTab';
import { ExpensesTab } from './components/ExpensesTab';
import { SettlementsTab } from './components/SettlementsTab';
import { IdeasTab } from './components/IdeasTab';
import { AddExpenseModal } from './components/modals/AddExpenseModal';
import { AddPackingItemModal } from './components/modals/AddPackingItemModal';
import { AddItineraryModal } from './components/modals/AddItineraryModal';
import { ExportReportModal } from './components/modals/ExportReportModal';
import { ManageParticipantsModal } from './components/modals/ManageParticipantsModal';
import { createTripFromTemplate } from './domain/templates';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('overview');

  // Modals state
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isAddPackingOpen, setIsAddPackingOpen] = useState(false);
  const [isAddItineraryOpen, setIsAddItineraryOpen] = useState(false);
  const [isExportReportOpen, setIsExportReportOpen] = useState(false);
  const [isParticipantsOpen, setIsParticipantsOpen] = useState(false);

  const {
    trip,
    resetToDemo,
    loadTrip,
    updateParticipantName,
    addParticipant,
    removeParticipant,
    addExpense,
    deleteExpense,
    addPackingItem,
    togglePackingItem,
    deletePackingItem,
    addItineraryItem,
    toggleItineraryStatus,
    deleteItineraryItem,
    settleDebt,
    balances,
    simplifiedDebts,
    totalSpending,
    packingProgress,
  } = useTripStore();

  const handleSelectTemplate = (templateId: string) => {
    const newTrip = createTripFromTemplate(templateId);
    loadTrip(newTrip);
    setActiveTab('overview');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-900">
      {/* Top Navbar */}
      <Navbar
        trip={trip}
        onResetDemo={resetToDemo}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenExportModal={() => setIsExportReportOpen(true)}
        onOpenParticipantsModal={() => setIsParticipantsOpen(true)}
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
            onOpenAddModal={() => setIsAddItineraryOpen(true)}
            onDeleteItem={deleteItineraryItem}
          />
        )}

        {activeTab === 'packing' && (
          <PackingTab
            trip={trip}
            onToggleItem={togglePackingItem}
            onOpenAddModal={() => setIsAddPackingOpen(true)}
            onDeleteItem={deletePackingItem}
          />
        )}

        {activeTab === 'expenses' && (
          <ExpensesTab
            trip={trip}
            totalSpending={totalSpending}
            onOpenAddModal={() => setIsAddExpenseOpen(true)}
            onDeleteExpense={deleteExpense}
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
            onSelectTemplate={handleSelectTemplate}
            currentTripId={trip.id}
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

      {/* Interactive Modals */}
      <AddExpenseModal
        isOpen={isAddExpenseOpen}
        onClose={() => setIsAddExpenseOpen(false)}
        trip={trip}
        onAddExpense={addExpense}
      />

      <AddPackingItemModal
        isOpen={isAddPackingOpen}
        onClose={() => setIsAddPackingOpen(false)}
        trip={trip}
        onAddItem={addPackingItem}
      />

      <AddItineraryModal
        isOpen={isAddItineraryOpen}
        onClose={() => setIsAddItineraryOpen(false)}
        trip={trip}
        onAddItem={addItineraryItem}
      />

      <ExportReportModal
        isOpen={isExportReportOpen}
        onClose={() => setIsExportReportOpen(false)}
        trip={trip}
        balances={balances}
        simplifiedDebts={simplifiedDebts}
        totalSpending={totalSpending}
      />

      <ManageParticipantsModal
        isOpen={isParticipantsOpen}
        onClose={() => setIsParticipantsOpen(false)}
        trip={trip}
        onUpdateName={updateParticipantName}
        onAddParticipant={addParticipant}
        onRemoveParticipant={removeParticipant}
      />
    </div>
  );
}
