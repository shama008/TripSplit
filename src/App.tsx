import { useState, useEffect } from 'react';
import { useTripStore } from './store/useTripStore';
import { useTheme } from './hooks/useTheme';
import { Navbar } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { OverviewTab } from './components/OverviewTab';
import { ItineraryTab } from './components/ItineraryTab';
import { PackingTab } from './components/PackingTab';
import { VaultTab } from './components/VaultTab';
import { ExpensesTab } from './components/ExpensesTab';
import { SettlementsTab } from './components/SettlementsTab';
import { GroupKittyWidget } from './components/GroupKittyWidget';
import { IdeasTab } from './components/IdeasTab';
import { AddExpenseModal } from './components/modals/AddExpenseModal';
import { AddPackingItemModal } from './components/modals/AddPackingItemModal';
import { AddItineraryModal } from './components/modals/AddItineraryModal';
import { ExportReportModal } from './components/modals/ExportReportModal';
import { ManageParticipantsModal } from './components/modals/ManageParticipantsModal';
import { CreateTripModal } from './components/modals/CreateTripModal';
import { ShortcutsModal } from './components/modals/ShortcutsModal';
import { TripSwitcherModal } from './components/modals/TripSwitcherModal';
import { CurrencyRatesModal } from './components/modals/CurrencyRatesModal';
import { SetBudgetModal } from './components/modals/SetBudgetModal';
import { DataPortabilityModal } from './components/modals/DataPortabilityModal';
import { EditTripModal } from './components/modals/EditTripModal';
import { ShareTripModal } from './components/modals/ShareTripModal';
import { ImportSharedTripModal } from './components/modals/ImportSharedTripModal';
import { AuthModal } from './components/modals/AuthModal';
import { UserProfileModal } from './components/modals/UserProfileModal';
import { FriendsModal } from './components/modals/FriendsModal';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { createTripFromTemplate } from './domain/templates';
import { extractSharedTripFromUrl } from './domain/tripSharing';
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
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isTripSwitcherOpen, setIsTripSwitcherOpen] = useState(false);
  const [isCurrencyRatesOpen, setIsCurrencyRatesOpen] = useState(false);
  const [isSetBudgetOpen, setIsSetBudgetOpen] = useState(false);
  const [isDataPortabilityOpen, setIsDataPortabilityOpen] = useState(false);
  const [isEditTripOpen, setIsEditTripOpen] = useState(false);
  const [isShareTripOpen, setIsShareTripOpen] = useState(false);
  const [isImportSharedOpen, setIsImportSharedOpen] = useState(false);
  const [incomingSharedTrip, setIncomingSharedTrip] = useState<Trip | null>(null);

  // Auth modals
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isUserProfileOpen, setIsUserProfileOpen] = useState(false);
  const [isFriendsOpen, setIsFriendsOpen] = useState(false);

  const {
    trips,
    activeTripId,
    trip,
    switchTrip,
    createTrip,
    duplicateTrip,
    deleteTrip,
    resetToDemo,
    loadTrip,
    updateTripDetails,
    updateParticipantName,
    updateParticipantPaymentDetails,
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
    enableGroupKitty,
    addKittyContribution,
    toggleGroupKitty,
    updateExchangeRates,
    resetExchangeRates,
    setTripBudget,
    addVaultItem,
    updateVaultItem,
    deleteVaultItem,
    togglePinVaultItem,
    balances,
    simplifiedDebts,
    totalSpending,
    packingProgress,
    kittySummary,
    budgetSummary,
  } = useTripStore();

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeTab]);

  const handleSelectTemplate = (templateId: string) => {
    const newTrip = createTripFromTemplate(templateId);
    createTrip(newTrip);
    handleTabChange('overview');
  };

  const handleCreateTrip = (newTrip: Trip) => {
    createTrip(newTrip);
    handleTabChange('overview');
  };

  const handleImportTrip = (importedTrip: Trip) => {
    loadTrip(importedTrip);
    handleTabChange('overview');
  };

  // Listen for incoming shared trip links in URL hash (#share=...)
  useEffect(() => {
    const handleCheckHash = () => {
      if (typeof window === 'undefined') return;
      const extracted = extractSharedTripFromUrl(window.location.href);
      if (extracted) {
        setIncomingSharedTrip(extracted);
        setIsImportSharedOpen(true);
      }
    };

    handleCheckHash();
    window.addEventListener('hashchange', handleCheckHash);
    return () => window.removeEventListener('hashchange', handleCheckHash);
  }, []);

  const handleConfirmSharedImport = (incoming: Trip) => {
    // If a trip with the same ID already exists, create a unique clone ID
    const exists = trips.some((t) => t.id === incoming.id);
    const tripToLoad: Trip = exists
      ? {
          ...incoming,
          id: `trip-shared-${Date.now()}`,
          name: `${incoming.name} (Спільна)`,
        }
      : incoming;

    loadTrip(tripToLoad);
    setIsImportSharedOpen(false);
    setIncomingSharedTrip(null);
    handleTabChange('overview');

    if (typeof window !== 'undefined' && window.location.hash.includes('share=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  const handleCancelSharedImport = () => {
    setIsImportSharedOpen(false);
    setIncomingSharedTrip(null);
    if (typeof window !== 'undefined' && window.location.hash.includes('share=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  const hasOpenModal =
    isAddExpenseOpen ||
    isAddPackingOpen ||
    isAddItineraryOpen ||
    isExportReportOpen ||
    isParticipantsOpen ||
    isCreateTripOpen ||
    isShortcutsOpen ||
    isTripSwitcherOpen ||
    isCurrencyRatesOpen ||
    isSetBudgetOpen ||
    isDataPortabilityOpen ||
    isEditTripOpen ||
    isShareTripOpen ||
    isImportSharedOpen ||
    isAuthOpen ||
    isUserProfileOpen ||
    isFriendsOpen;

  const handleCloseModals = () => {
    setIsAddExpenseOpen(false);
    setIsAddPackingOpen(false);
    setIsAddItineraryOpen(false);
    setIsExportReportOpen(false);
    setIsParticipantsOpen(false);
    setIsCreateTripOpen(false);
    setIsShortcutsOpen(false);
    setIsTripSwitcherOpen(false);
    setIsCurrencyRatesOpen(false);
    setIsSetBudgetOpen(false);
    setIsDataPortabilityOpen(false);
    setIsEditTripOpen(false);
    setIsShareTripOpen(false);
    setIsImportSharedOpen(false);
  };

  useKeyboardShortcuts({
    onOpenAddExpense: () => setIsAddExpenseOpen(true),
    onOpenCreateTrip: () => setIsCreateTripOpen(true),
    onOpenParticipants: () => setIsParticipantsOpen(true),
    onOpenExportReport: () => setIsExportReportOpen(true),
    onOpenShortcuts: () => setIsShortcutsOpen(true),
    onOpenTripSwitcher: () => setIsTripSwitcherOpen(true),
    onOpenCurrencyRates: () => setIsCurrencyRatesOpen(true),
    onOpenSetBudget: () => setIsSetBudgetOpen(true),
    onOpenDataPortability: () => setIsDataPortabilityOpen(true),
    onCloseModals: handleCloseModals,
    onTabChange: handleTabChange,
    hasOpenModal,
  });

  return (
    <div className="min-h-screen app-theme-bg text-neutral-900 dark:text-neutral-100 transition-colors duration-200 flex flex-col">
      {/* Top Navbar */}
      <Navbar
        trip={trip}
        trips={trips}
        onOpenTripSwitcher={() => setIsTripSwitcherOpen(true)}
        onResetDemo={resetToDemo}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onOpenExportModal={() => setIsExportReportOpen(true)}
        onOpenParticipantsModal={() => setIsParticipantsOpen(true)}
        theme={theme}
        onSetTheme={setTheme}
        onOpenCreateTripModal={() => setIsCreateTripOpen(true)}
        onOpenShortcutsModal={() => setIsShortcutsOpen(true)}
        onOpenCurrencyRatesModal={() => setIsCurrencyRatesOpen(true)}
        onOpenShareTripModal={() => setIsShareTripOpen(true)}
        onOpenAuthModal={() => setIsAuthOpen(true)}
        onOpenUserProfile={() => setIsUserProfileOpen(true)}
        onOpenFriends={() => setIsFriendsOpen(true)}
      />

      {/* Main Container */}
      <main className="flex-1 w-full">
        {activeTab === 'landing' && (
          <div key="landing" className="animate-fade-in-up">
            <LandingPage
              trip={trip}
              tripsCount={trips.length}
              onOpenTripWorkspace={() => handleTabChange('overview')}
              onOpenCreateTripModal={() => setIsCreateTripOpen(true)}
              onOpenTemplates={() => handleTabChange('ideas')}
              onLoadDemoTrip={() => { resetToDemo(); handleTabChange('overview'); }}
              onOpenTripSwitcher={() => setIsTripSwitcherOpen(true)}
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
                kittySummary={kittySummary}
                budgetSummary={budgetSummary}
                onNavigateTab={handleTabChange}
                onOpenSetBudget={() => setIsSetBudgetOpen(true)}
                onOpenDataPortability={() => setIsDataPortabilityOpen(true)}
                onOpenEditTrip={() => setIsEditTripOpen(true)}
                onOpenShareTrip={() => setIsShareTripOpen(true)}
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

            {activeTab === 'vault' && (
              <VaultTab
                items={trip.vaultItems || []}
                onAddItem={addVaultItem}
                onUpdateItem={updateVaultItem}
                onDeleteItem={deleteVaultItem}
                onTogglePin={togglePinVaultItem}
              />
            )}

            {activeTab === 'expenses' && (
              <ExpensesTab
                trip={trip}
                totalSpending={totalSpending}
                onOpenAddModal={() => setIsAddExpenseOpen(true)}
                onDeleteExpense={deleteExpense}
                kittySummary={kittySummary}
                onNavigateTab={setActiveTab}
                onOpenCurrencyRates={() => setIsCurrencyRatesOpen(true)}
              />
            )}

            {activeTab === 'kitty' && (
              <div className="space-y-6">
                <GroupKittyWidget
                  trip={trip}
                  kittySummary={kittySummary}
                  onEnableKitty={enableGroupKitty}
                  onAddContribution={addKittyContribution}
                  onToggleKitty={toggleGroupKitty}
                  onOpenAddExpense={() => setIsAddExpenseOpen(true)}
                />
              </div>
            )}

            {activeTab === 'settlements' && (
              <SettlementsTab
                trip={trip}
                balances={balances}
                simplifiedDebts={simplifiedDebts}
                onSettleDebt={settleDebt}
                kittySummary={kittySummary}
                onEnableKitty={enableGroupKitty}
                onAddKittyContribution={addKittyContribution}
                onToggleKitty={toggleGroupKitty}
                onOpenAddExpense={() => setIsAddExpenseOpen(true)}
                onUpdatePaymentDetails={updateParticipantPaymentDetails}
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
      <footer className="border-t border-neutral-200 dark:border-neutral-800 py-4 text-center text-xs text-neutral-500 dark:text-neutral-400">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-medium">
            <strong>TripSplit</strong> — Travel Planner &amp; Expense Optimizer
          </p>
          <div className="flex items-center gap-3 text-neutral-400 dark:text-neutral-500">
            <button
              onClick={() => setIsShortcutsOpen(true)}
              className="hover:text-accent font-medium transition flex items-center gap-1.5"
              title="Відкрити список гарячих клавіш"
            >
              <span>Шорткати:</span>
              <kbd className="px-1.5 py-0.5 rounded bg-neutral-200/80 dark:bg-neutral-800 text-[10px] font-mono font-bold text-neutral-700 dark:text-neutral-300 border border-neutral-300/80 dark:border-neutral-700">
                ?
              </kbd>
            </button>
          </div>
        </div>
      </footer>

      {/* Interactive Modals */}
      <AddExpenseModal
        isOpen={isAddExpenseOpen}
        onClose={() => setIsAddExpenseOpen(false)}
        trip={trip}
        onAddExpense={addExpense}
        onOpenCurrencyRates={() => setIsCurrencyRatesOpen(true)}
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
        onUpdatePaymentDetails={updateParticipantPaymentDetails}
      />

      <CreateTripModal
        isOpen={isCreateTripOpen}
        onClose={() => setIsCreateTripOpen(false)}
        onCreateTrip={handleCreateTrip}
      />

      <ShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />

      <TripSwitcherModal
        isOpen={isTripSwitcherOpen}
        onClose={() => setIsTripSwitcherOpen(false)}
        trips={trips}
        activeTripId={activeTripId}
        onSwitchTrip={(tripId) => {
          switchTrip(tripId);
          setActiveTab('overview');
        }}
        onCreateTrip={() => {
          setIsTripSwitcherOpen(false);
          setIsCreateTripOpen(true);
        }}
        onDuplicateTrip={(tripId) => {
          duplicateTrip(tripId);
        }}
        onDeleteTrip={(tripId) => {
          deleteTrip(tripId);
        }}
        onOpenTemplates={() => {
          setIsTripSwitcherOpen(false);
          setActiveTab('ideas');
        }}
        onResetDemo={() => {
          resetToDemo();
        }}
      />

      <CurrencyRatesModal
        isOpen={isCurrencyRatesOpen}
        onClose={() => setIsCurrencyRatesOpen(false)}
        trip={trip}
        onUpdateRates={updateExchangeRates}
        onResetRates={resetExchangeRates}
      />

      <SetBudgetModal
        isOpen={isSetBudgetOpen}
        onClose={() => setIsSetBudgetOpen(false)}
        trip={trip}
        onSaveBudget={setTripBudget}
      />

      <DataPortabilityModal
        isOpen={isDataPortabilityOpen}
        onClose={() => setIsDataPortabilityOpen(false)}
        trip={trip}
        onImportTrip={handleImportTrip}
      />

      <EditTripModal
        isOpen={isEditTripOpen}
        onClose={() => setIsEditTripOpen(false)}
        trip={trip}
        onUpdateTrip={updateTripDetails}
      />

      <ShareTripModal
        isOpen={isShareTripOpen}
        onClose={() => setIsShareTripOpen(false)}
        trip={trip}
      />

      <ImportSharedTripModal
        isOpen={isImportSharedOpen}
        trip={incomingSharedTrip}
        onConfirm={handleConfirmSharedImport}
        onCancel={handleCancelSharedImport}
      />

      {/* Auth Modals */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />

      <UserProfileModal
        isOpen={isUserProfileOpen}
        onClose={() => setIsUserProfileOpen(false)}
      />

      <FriendsModal
        isOpen={isFriendsOpen}
        onClose={() => setIsFriendsOpen(false)}
      />
    </div>
  );
}
