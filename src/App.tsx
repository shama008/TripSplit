import { useState, useEffect, lazy, Suspense } from 'react';
import { useTripStore } from './store/useTripStore';
import { useTheme } from './hooks/useTheme';
import { useToast } from './context/ToastContext';
import { Navbar } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { OverviewTab } from './components/OverviewTab';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { createTripFromTemplate } from './domain/templates';
import { GuideTabId } from './domain/helpGuideData';
import { FeatureHintBanner } from './components/common/FeatureHintBanner';
import { Expense, Trip } from './domain/types';

// Lazy-loaded heavy workspace tabs (code-splitting)
const ItineraryTab = lazy(() =>
  import('./components/ItineraryTab').then((m) => ({ default: m.ItineraryTab }))
);
const PackingTab = lazy(() =>
  import('./components/PackingTab').then((m) => ({ default: m.PackingTab }))
);
const VaultTab = lazy(() =>
  import('./components/VaultTab').then((m) => ({ default: m.VaultTab }))
);
const ExpensesTab = lazy(() =>
  import('./components/ExpensesTab').then((m) => ({ default: m.ExpensesTab }))
);
const SettlementsTab = lazy(() =>
  import('./components/SettlementsTab').then((m) => ({ default: m.SettlementsTab }))
);
const GroupKittyWidget = lazy(() =>
  import('./components/GroupKittyWidget').then((m) => ({ default: m.GroupKittyWidget }))
);
const IdeasTab = lazy(() =>
  import('./components/IdeasTab').then((m) => ({ default: m.IdeasTab }))
);

// Lazy-loaded modals (loaded on demand)
const AddExpenseModal = lazy(() =>
  import('./components/modals/AddExpenseModal').then((m) => ({ default: m.AddExpenseModal }))
);
const AddPackingItemModal = lazy(() =>
  import('./components/modals/AddPackingItemModal').then((m) => ({ default: m.AddPackingItemModal }))
);
const AddItineraryModal = lazy(() =>
  import('./components/modals/AddItineraryModal').then((m) => ({ default: m.AddItineraryModal }))
);
const ExportReportModal = lazy(() =>
  import('./components/modals/ExportReportModal').then((m) => ({ default: m.ExportReportModal }))
);
const ManageParticipantsModal = lazy(() =>
  import('./components/modals/ManageParticipantsModal').then((m) => ({ default: m.ManageParticipantsModal }))
);
const CreateTripModal = lazy(() =>
  import('./components/modals/CreateTripModal').then((m) => ({ default: m.CreateTripModal }))
);
const ShortcutsModal = lazy(() =>
  import('./components/modals/ShortcutsModal').then((m) => ({ default: m.ShortcutsModal }))
);
const TripSwitcherModal = lazy(() =>
  import('./components/modals/TripSwitcherModal').then((m) => ({ default: m.TripSwitcherModal }))
);
const CurrencyRatesModal = lazy(() =>
  import('./components/modals/CurrencyRatesModal').then((m) => ({ default: m.CurrencyRatesModal }))
);
const SetBudgetModal = lazy(() =>
  import('./components/modals/SetBudgetModal').then((m) => ({ default: m.SetBudgetModal }))
);
const DataPortabilityModal = lazy(() =>
  import('./components/modals/DataPortabilityModal').then((m) => ({ default: m.DataPortabilityModal }))
);
const EditTripModal = lazy(() =>
  import('./components/modals/EditTripModal').then((m) => ({ default: m.EditTripModal }))
);
const ShareTripModal = lazy(() =>
  import('./components/modals/ShareTripModal').then((m) => ({ default: m.ShareTripModal }))
);
const ImportSharedTripModal = lazy(() =>
  import('./components/modals/ImportSharedTripModal').then((m) => ({ default: m.ImportSharedTripModal }))
);
const AuthModal = lazy(() =>
  import('./components/modals/AuthModal').then((m) => ({ default: m.AuthModal }))
);
const UserProfileModal = lazy(() =>
  import('./components/modals/UserProfileModal').then((m) => ({ default: m.UserProfileModal }))
);
const FriendsModal = lazy(() =>
  import('./components/modals/FriendsModal').then((m) => ({ default: m.FriendsModal }))
);
const HelpGuideModal = lazy(() =>
  import('./components/modals/HelpGuideModal').then((m) => ({ default: m.HelpGuideModal }))
);

function TabLoadingFallback() {
  return (
    <div className="py-16 flex flex-col items-center justify-center gap-3 text-neutral-400">
      <div className="w-6 h-6 rounded-full border-2 border-neutral-300 dark:border-neutral-700 border-t-neutral-900 dark:border-t-neutral-100 animate-spin" />
      <span className="text-xs font-medium">Завантаження розділу...</span>
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('landing');
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  // Modals state
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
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

  // Auth & Guide modals
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isUserProfileOpen, setIsUserProfileOpen] = useState(false);
  const [isFriendsOpen, setIsFriendsOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [guideSection, setGuideSection] = useState<GuideTabId>('overview');

  const handleOpenGuide = (sectionId?: GuideTabId) => {
    const resolved: GuideTabId =
      sectionId ||
      (['overview', 'itinerary', 'packing', 'vault', 'expenses', 'kitty', 'settlements'].includes(activeTab)
        ? (activeTab as GuideTabId)
        : 'overview');
    setGuideSection(resolved);
    setIsGuideOpen(true);
  };

  const {
    trips,
    activeTripId,
    activeParticipantId,
    setActiveParticipantForTrip,
    storageWarning,
    syncStatus,
    lastSyncedAt,
    syncNow,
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
    updateExpense,
    deleteExpense,
    addPackingItem,
    addPackingItemsBatch,
    togglePackingItem,
    deletePackingItem,
    addItineraryItem,
    toggleItineraryStatus,
    deleteItineraryItem,
    reorderDayItinerary,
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

  useEffect(() => {
    if (storageWarning) {
      showToast(storageWarning, 'error');
    }
  }, [storageWarning, showToast]);

  const handleSyncNow = async () => {
    const result = await syncNow();
    showToast(result.message, result.ok ? 'success' : 'info');
  };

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

  const clearShareUrlParam = () => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    let changed = false;
    if (url.hash.includes('share=')) {
      url.hash = '';
      changed = true;
    }
    if (url.searchParams.has('share')) {
      url.searchParams.delete('share');
      changed = true;
    }
    if (changed) {
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  };

  // Listen for incoming shared trip links in URL hash (#share=...) only when present
  useEffect(() => {
    let active = true;
    const handleCheckHash = () => {
      if (typeof window === 'undefined') return;
      const href = window.location.href;
      if (!href.includes('share=')) return;
      import('./domain/tripSharing')
        .then(({ extractSharedTripFromUrl }) => {
          if (!active) return;
          const extracted = extractSharedTripFromUrl(href);
          if (extracted) {
            setIncomingSharedTrip(extracted);
            setIsImportSharedOpen(true);
          }
        })
        .catch(() => undefined);
    };

    handleCheckHash();
    window.addEventListener('hashchange', handleCheckHash);
    return () => {
      active = false;
      window.removeEventListener('hashchange', handleCheckHash);
    };
  }, []);

  const handleConfirmSharedImport = (incoming: Trip) => {
    const exists = trips.some(
      (t) =>
        t.id === incoming.id ||
        (t.name === incoming.name &&
          t.destination === incoming.destination &&
          t.startDate === incoming.startDate)
    );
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
    clearShareUrlParam();
    showToast(`Подорож "${tripToLoad.name}" імпортовано`, 'success');
  };

  const handleCancelSharedImport = () => {
    setIsImportSharedOpen(false);
    setIncomingSharedTrip(null);
    clearShareUrlParam();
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
    isFriendsOpen ||
    isGuideOpen;

  // Lock body scroll when any modal is active
  useEffect(() => {
    document.body.style.overflow = hasOpenModal ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [hasOpenModal]);

  const handleCloseModals = () => {
    setIsAddExpenseOpen(false);
    setEditingExpense(null);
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
    setIsAuthOpen(false);
    setIsUserProfileOpen(false);
    setIsFriendsOpen(false);
    setIsGuideOpen(false);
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
        onOpenGuideModal={() => handleOpenGuide()}
        syncStatus={syncStatus}
        lastSyncedAt={lastSyncedAt}
        onSyncNow={handleSyncNow}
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
              onOpenGuideModal={() => handleOpenGuide('overview')}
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
                activeParticipantId={activeParticipantId}
                onSelectActiveParticipant={setActiveParticipantForTrip}
                onNavigateTab={handleTabChange}
                onOpenSetBudget={() => setIsSetBudgetOpen(true)}
                onOpenDataPortability={() => setIsDataPortabilityOpen(true)}
                onOpenEditTrip={() => setIsEditTripOpen(true)}
                onOpenShareTrip={() => setIsShareTripOpen(true)}
                onOpenGuide={handleOpenGuide}
              />
            )}

            <Suspense fallback={<TabLoadingFallback />}>
              {activeTab === 'itinerary' && (
                <ItineraryTab
                  trip={trip}
                  onToggleStatus={toggleItineraryStatus}
                  onOpenAddModal={() => setIsAddItineraryOpen(true)}
                  onDeleteItem={deleteItineraryItem}
                  onReorderDay={reorderDayItinerary}
                  onOpenGuide={handleOpenGuide}
                />
              )}

              {activeTab === 'packing' && (
                <PackingTab
                  trip={trip}
                  activeParticipantId={activeParticipantId}
                  onToggleItem={togglePackingItem}
                  onOpenAddModal={() => setIsAddPackingOpen(true)}
                  onAddItemsBatch={addPackingItemsBatch}
                  onDeleteItem={deletePackingItem}
                  onOpenGuide={handleOpenGuide}
                />
              )}

              {activeTab === 'vault' && (
                <VaultTab
                  trip={trip}
                  items={trip.vaultItems || []}
                  onAddItem={addVaultItem}
                  onUpdateItem={updateVaultItem}
                  onDeleteItem={deleteVaultItem}
                  onTogglePin={togglePinVaultItem}
                  onOpenGuide={handleOpenGuide}
                />
              )}

              {activeTab === 'expenses' && (
                <ExpensesTab
                  trip={trip}
                  totalSpending={totalSpending}
                  onOpenAddModal={() => {
                    setEditingExpense(null);
                    setIsAddExpenseOpen(true);
                  }}
                  onEditExpense={(exp) => {
                    setEditingExpense(exp);
                    setIsAddExpenseOpen(true);
                  }}
                  onDeleteExpense={deleteExpense}
                  onRestoreExpense={addExpense}
                  kittySummary={kittySummary}
                  onNavigateTab={setActiveTab}
                  onOpenCurrencyRates={() => setIsCurrencyRatesOpen(true)}
                  onOpenGuide={handleOpenGuide}
                />
              )}

              {activeTab === 'kitty' && (
                <div className="space-y-6">
                  <FeatureHintBanner tabId="kitty" onOpenGuide={handleOpenGuide} />
                  <GroupKittyWidget
                    trip={trip}
                    kittySummary={kittySummary}
                    onEnableKitty={enableGroupKitty}
                    onAddContribution={addKittyContribution}
                    onToggleKitty={toggleGroupKitty}
                    onOpenAddExpense={() => {
                      setEditingExpense(null);
                      setIsAddExpenseOpen(true);
                    }}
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
                  onOpenAddExpense={() => {
                    setEditingExpense(null);
                    setIsAddExpenseOpen(true);
                  }}
                  onUpdatePaymentDetails={updateParticipantPaymentDetails}
                  onOpenGuide={handleOpenGuide}
                />
              )}

              {activeTab === 'ideas' && (
                <IdeasTab
                  onSelectTemplate={handleSelectTemplate}
                  currentTripId={trip.id}
                />
              )}
            </Suspense>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 py-4 text-center text-xs text-neutral-500 dark:text-neutral-400">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-medium">
            <strong>TripSplit</strong> — Travel Planner &amp; Expense Optimizer
          </p>
          <div className="flex items-center gap-4 text-neutral-400 dark:text-neutral-500">
            <button
              onClick={() => handleOpenGuide()}
              className="hover:text-accent font-medium transition"
            >
              Гід та інструкції
            </button>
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

      {/* Interactive Modals (loaded on demand) */}
      <Suspense fallback={null}>
        {isAddExpenseOpen && (
          <AddExpenseModal
            isOpen={isAddExpenseOpen}
            onClose={() => {
              setIsAddExpenseOpen(false);
              setEditingExpense(null);
            }}
            trip={trip}
            editExpense={editingExpense}
            onAddExpense={addExpense}
            onUpdateExpense={updateExpense}
            onOpenCurrencyRates={() => setIsCurrencyRatesOpen(true)}
          />
        )}

        {isAddPackingOpen && (
          <AddPackingItemModal
            isOpen={isAddPackingOpen}
            onClose={() => setIsAddPackingOpen(false)}
            trip={trip}
            onAddItem={addPackingItem}
          />
        )}

        {isAddItineraryOpen && (
          <AddItineraryModal
            isOpen={isAddItineraryOpen}
            onClose={() => setIsAddItineraryOpen(false)}
            trip={trip}
            onAddItem={addItineraryItem}
          />
        )}

        {isExportReportOpen && (
          <ExportReportModal
            isOpen={isExportReportOpen}
            onClose={() => setIsExportReportOpen(false)}
            trip={trip}
            balances={balances}
            simplifiedDebts={simplifiedDebts}
            totalSpending={totalSpending}
          />
        )}

        {isParticipantsOpen && (
          <ManageParticipantsModal
            isOpen={isParticipantsOpen}
            onClose={() => setIsParticipantsOpen(false)}
            trip={trip}
            activeParticipantId={activeParticipantId}
            onSelectActiveParticipant={setActiveParticipantForTrip}
            onUpdateName={updateParticipantName}
            onAddParticipant={addParticipant}
            onRemoveParticipant={removeParticipant}
            onUpdatePaymentDetails={updateParticipantPaymentDetails}
          />
        )}

        {isCreateTripOpen && (
          <CreateTripModal
            isOpen={isCreateTripOpen}
            onClose={() => setIsCreateTripOpen(false)}
            onCreateTrip={handleCreateTrip}
          />
        )}

        {isShortcutsOpen && (
          <ShortcutsModal
            isOpen={isShortcutsOpen}
            onClose={() => setIsShortcutsOpen(false)}
          />
        )}

        {isTripSwitcherOpen && (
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
        )}

        {isCurrencyRatesOpen && (
          <CurrencyRatesModal
            isOpen={isCurrencyRatesOpen}
            onClose={() => setIsCurrencyRatesOpen(false)}
            trip={trip}
            onUpdateRates={updateExchangeRates}
            onResetRates={resetExchangeRates}
          />
        )}

        {isSetBudgetOpen && (
          <SetBudgetModal
            isOpen={isSetBudgetOpen}
            onClose={() => setIsSetBudgetOpen(false)}
            trip={trip}
            onSaveBudget={setTripBudget}
          />
        )}

        {isDataPortabilityOpen && (
          <DataPortabilityModal
            isOpen={isDataPortabilityOpen}
            onClose={() => setIsDataPortabilityOpen(false)}
            trip={trip}
            onImportTrip={handleImportTrip}
          />
        )}

        {isEditTripOpen && (
          <EditTripModal
            isOpen={isEditTripOpen}
            onClose={() => setIsEditTripOpen(false)}
            trip={trip}
            onUpdateTrip={updateTripDetails}
          />
        )}

        {isShareTripOpen && (
          <ShareTripModal
            isOpen={isShareTripOpen}
            onClose={() => setIsShareTripOpen(false)}
            trip={trip}
          />
        )}

        {isImportSharedOpen && (
          <ImportSharedTripModal
            isOpen={isImportSharedOpen}
            trip={incomingSharedTrip}
            onConfirm={handleConfirmSharedImport}
            onCancel={handleCancelSharedImport}
          />
        )}

        {/* Auth Modals */}
        {isAuthOpen && (
          <AuthModal
            isOpen={isAuthOpen}
            onClose={() => setIsAuthOpen(false)}
          />
        )}

        {isUserProfileOpen && (
          <UserProfileModal
            isOpen={isUserProfileOpen}
            onClose={() => setIsUserProfileOpen(false)}
          />
        )}

        {isFriendsOpen && (
          <FriendsModal
            isOpen={isFriendsOpen}
            onClose={() => setIsFriendsOpen(false)}
          />
        )}

        {isGuideOpen && (
          <HelpGuideModal
            isOpen={isGuideOpen}
            onClose={() => setIsGuideOpen(false)}
            initialSection={guideSection}
            onNavigateTab={handleTabChange}
          />
        )}
      </Suspense>
    </div>
  );
}
