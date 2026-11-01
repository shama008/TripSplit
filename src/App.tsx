import { useState } from 'react';
import { useTripStore } from './store/useTripStore';
import { useTheme } from './hooks/useTheme';
import { Navbar } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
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
import { CreateTripModal } from './components/modals/CreateTripModal';
import { createTripFromTemplate } from './domain/templates';
import { Trip } from './domain/types';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('landing');
  const { theme, setTheme } = useTheme();

  // Modals state
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isAddPackingOpen, setIsAddPackingOpen] = useState(false);
  const [isAddItineraryOpen, setIsAddItineraryOpen] = useState(false);
  const [isExportReportOpen, setIsExportReportOpen] = useState(false);
  const [isParticipantsOpen, setIsParticipantsOpen] = useState(false);
  const [isCreateTripOpen, setIsCreateTripOpen] = useState(false);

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

  const handleCreateTrip = (newTrip: Trip) => {
    loadTrip(newTrip);
    setActiveTab('overview');
  };

  return (
    <div className="min-h-screen app-theme-bg text-zinc-900 dark:text-zinc-100 transition-colors duration-200 flex flex-col">
      {/* Top Navbar */}
      <Navbar
        trip={trip}
        onResetDemo={resetToDemo}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenExportModal={() => setIsExportReportOpen(true)}
        onOpenParticipantsModal={() => setIsParticipantsOpen(true)}
        theme={theme}
        onSetTheme={setTheme}
        onOpenCreateTripModal={() => setIsCreateTripOpen(true)}
      />

      {/* Main Container */}
      <main className="flex-1 w-full">
        {activeTab === 'landing' && (
          <div key="landing" className="animate-fade-in-up">
            <LandingPage
              trip={trip}
              onOpenTripWorkspace={() => setActiveTab('overview')}
              onOpenCreateTripModal={() => setIsCreateTripOpen(true)}
              onOpenTemplates={() => setActiveTab('ideas')}
              onLoadDemoTrip={() => { resetToDemo(); setActiveTab('overview'); }}
            />
          </div>
        )}

        {activeTab !== 'landing' && (
          <div key={activeTab} className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 animate-fade-in-up">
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
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-200/80 dark:border-zinc-800/80 card-theme py-5 text-center text-xs text-zinc-500 dark:text-zinc-400">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-medium">
            🧭 <strong>TripSplit</strong> • All-in-One Travel Planner &amp; Expense Optimization OS
          </p>
          <div className="flex items-center gap-4 text-zinc-400 dark:text-zinc-500">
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

      <CreateTripModal
        isOpen={isCreateTripOpen}
        onClose={() => setIsCreateTripOpen(false)}
        onCreateTrip={handleCreateTrip}
      />
    </div>
  );
}
