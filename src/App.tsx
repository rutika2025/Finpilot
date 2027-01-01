import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AccountProfile,
  AppPreferences,
  Category,
  ExpenseCategory,
  LeakStatus,
  NavPage,
  RecurringItem,
  RecurringStatus,
  SavingsGoal,
  SmartBudget,
  Transaction,
} from './types/finance';
import {
  createInitialTransactions,
  INITIAL_BUDGETS,
  INITIAL_GOALS,
  INITIAL_PREFERENCES,
  INITIAL_PROFILE,
} from './data/sampleData';
import {
  computeBudgetProgress,
  computeCategoryBreakdown,
  computeMoneyWeather,
  computeMonthlySummaries,
  computeSafeToSpend,
  DEFAULT_ANALYSIS_MONTH,
  detectMoneyLeaks,
  detectRecurringItems,
  getAvailableMonths,
} from './utils/finance';
import { formatINR, getMonthKey } from './utils/format';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { AddTransactionModal } from './components/AddTransactionModal';
import { OverviewPage } from './pages/OverviewPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { BillsPage } from './pages/BillsPage';
import { SafeToSpendPage } from './pages/SafeToSpendPage';
import { GoalsPage } from './pages/GoalsPage';
import { MoneyWeatherPage } from './pages/MoneyWeatherPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { LeaksPage } from './pages/LeaksPage';
import { AssistantPage } from './pages/AssistantPage';
import { SmartBudgetsPage } from './pages/SmartBudgetsPage';
import { SettingsPage } from './pages/SettingsPage';

const STORAGE_KEY = 'finpilot_state_v1';

interface PersistedState {
  transactions: Transaction[];
  goals: SavingsGoal[];
  profile: AccountProfile;
  budgets: SmartBudget[];
  preferences: AppPreferences;
  recurringStatus: Record<string, RecurringStatus>;
  recurringPaid: Record<string, boolean>;
  manualRecurring: RecurringItem[];
  leakStatuses: Record<string, LeakStatus>;
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.transactions) && parsed.transactions.length > 0 && parsed.profile) {
        return {
          transactions: parsed.transactions,
          goals: Array.isArray(parsed.goals) ? parsed.goals : INITIAL_GOALS,
          profile: { ...INITIAL_PROFILE, ...parsed.profile },
          budgets: Array.isArray(parsed.budgets) ? parsed.budgets : INITIAL_BUDGETS,
          preferences: { ...INITIAL_PREFERENCES, ...(parsed.preferences ?? {}) },
          recurringStatus: parsed.recurringStatus ?? {},
          recurringPaid: parsed.recurringPaid ?? {},
          manualRecurring: Array.isArray(parsed.manualRecurring) ? parsed.manualRecurring : [],
          leakStatuses: parsed.leakStatuses ?? {},
        };
      }
    }
  } catch {
    // Ignore corrupt localStorage and fall back to sample data
  }
  return {
    transactions: createInitialTransactions(),
    goals: INITIAL_GOALS,
    profile: INITIAL_PROFILE,
    budgets: INITIAL_BUDGETS,
    preferences: INITIAL_PREFERENCES,
    recurringStatus: {},
    recurringPaid: {},
    manualRecurring: [],
    leakStatuses: {},
  };
}

export function App() {
  const [state, setState] = useState<PersistedState>(loadState);
  const [activePage, setActivePage] = useState<NavPage>('overview');
  const [selectedMonth, setSelectedMonth] = useState<string>(
    () => state.preferences.defaultMonth || DEFAULT_ANALYSIS_MONTH
  );
  const [txCategoryJump, setTxCategoryJump] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Derived analytics
  const availableMonths = useMemo(
    () => getAvailableMonths(state.transactions),
    [state.transactions]
  );

  const summaries = useMemo(
    () => computeMonthlySummaries(state.transactions),
    [state.transactions]
  );

  const categories = useMemo(
    () => computeCategoryBreakdown(state.transactions, selectedMonth, false),
    [state.transactions, selectedMonth]
  );

  const recurring = useMemo(
    () =>
      detectRecurringItems(
        state.transactions,
        state.recurringStatus,
        state.recurringPaid,
        state.manualRecurring
      ),
    [state.transactions, state.recurringStatus, state.recurringPaid, state.manualRecurring]
  );

  const leaks = useMemo(
    () =>
      detectMoneyLeaks(
        state.transactions,
        recurring,
        state.leakStatuses,
        DEFAULT_ANALYSIS_MONTH
      ),
    [state.transactions, recurring, state.leakStatuses]
  );

  const safeToSpend = useMemo(
    () => computeSafeToSpend(state.profile, recurring, state.goals),
    [state.profile, recurring, state.goals]
  );

  const weather = useMemo(
    () =>
      computeMoneyWeather(
        summaries,
        state.profile,
        state.goals,
        recurring,
        leaks
      ),
    [summaries, state.profile, state.goals, recurring, leaks]
  );

  const budgets = useMemo(
    () =>
      computeBudgetProgress(
        state.transactions,
        state.budgets,
        selectedMonth,
        state.preferences.warningThresholdPct
      ),
    [state.transactions, state.budgets, selectedMonth, state.preferences.warningThresholdPct]
  );

  // Handlers
  const handleAddTransaction = (tx: Omit<Transaction, 'id'>) => {
    const created: Transaction = {
      ...tx,
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setState((prev) => ({
      ...prev,
      transactions: [created, ...prev.transactions].sort((a, b) =>
        a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id)
      ),
      profile: {
        ...prev.profile,
        liquidBalance: Math.max(
          0,
          prev.profile.liquidBalance + (tx.type === 'income' ? tx.amount : -tx.amount)
        ),
      },
    }));
    const mk = getMonthKey(tx.date);
    setSelectedMonth(mk);
    showToast(
      `Saved ${tx.merchant} (${tx.type === 'income' ? '+' : '-'}${formatINR(tx.amount)}) in ${tx.category}`
    );
  };

  const handleUpdateCategory = (id: string, category: Category) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) =>
        t.id === id ? { ...t, category, autoCategorized: false } : t
      ),
    }));
  };

  const handleDeleteTransaction = (id: string) => {
    setState((prev) => {
      const target = prev.transactions.find((t) => t.id === id);
      return {
        ...prev,
        transactions: prev.transactions.filter((t) => t.id !== id),
        profile: target
          ? {
              ...prev.profile,
              liquidBalance: Math.max(
                0,
                prev.profile.liquidBalance +
                  (target.type === 'income' ? -target.amount : target.amount)
              ),
            }
          : prev.profile,
      };
    });
    showToast('Transaction removed');
  };

  const handleUpdateRecurringStatus = (id: string, status: RecurringStatus) => {
    setState((prev) => ({
      ...prev,
      recurringStatus: { ...prev.recurringStatus, [id]: status },
    }));
  };

  const handleToggleBillPaid = (id: string) => {
    const item = recurring.find((r) => r.id === id);
    if (!item) return;
    const nextPaid = !item.paidThisCycle;
    setState((prev) => ({
      ...prev,
      recurringPaid: { ...prev.recurringPaid, [id]: nextPaid },
    }));
    showToast(nextPaid ? `Marked ${item.merchant} paid` : `Marked ${item.merchant} unpaid`);
  };

  const handleAddManualRecurring = (
    item: Omit<
      RecurringItem,
      'id' | 'occurrences' | 'priceCreepDelta' | 'lastPaidDate' | 'isManual'
    >
  ) => {
    const created: RecurringItem = {
      ...item,
      id: `rec-manual-${Date.now()}`,
      occurrences: 1,
      priceCreepDelta: 0,
      lastPaidDate: '2026-12-01',
      isManual: true,
    };
    setState((prev) => ({
      ...prev,
      manualRecurring: [...prev.manualRecurring, created],
    }));
    showToast(`Added ${item.merchant} to recurring bills`);
  };

  const handleUpdateProfile = (patch: Partial<AccountProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  };

  const handleAddGoal = (goal: Omit<SavingsGoal, 'id'>) => {
    const created: SavingsGoal = {
      ...goal,
      id: `goal-${Date.now()}`,
    };
    setState((prev) => ({ ...prev, goals: [...prev.goals, created] }));
    showToast(`Created goal "${goal.name}"`);
  };

  const handleUpdateGoal = (id: string, patch: Partial<SavingsGoal>) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    }));
    showToast('Goal updated');
  };

  const handleDeleteGoal = (id: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }));
    showToast('Goal deleted');
  };

  const handleContributeGoal = (id: string, amount: number, deductFromBalance: boolean) => {
    const goal = state.goals.find((g) => g.id === id);
    if (!goal) return;
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === id ? { ...g, currentAmount: g.currentAmount + amount } : g
      ),
      profile: deductFromBalance
        ? { ...prev.profile, liquidBalance: Math.max(0, prev.profile.liquidBalance - amount) }
        : prev.profile,
    }));
    showToast(`Added ${formatINR(amount)} to ${goal.name}`);
  };

  const handleUpdateLeakStatus = (id: string, status: LeakStatus) => {
    setState((prev) => ({
      ...prev,
      leakStatuses: { ...prev.leakStatuses, [id]: status },
    }));
    if (status === 'addressed') showToast('Marked leak as addressed');
  };

  const handleFilterByCategory = (category: ExpenseCategory) => {
    setTxCategoryJump(category);
    setActivePage('transactions');
  };

  const clearInitialCategory = useCallback(() => setTxCategoryJump(''), []);

  const handleUpdateBudget = (category: ExpenseCategory, monthlyLimit: number) => {
    setState((prev) => {
      const exists = prev.budgets.some((b) => b.category === category);
      const nextBudgets = exists
        ? prev.budgets.map((b) => (b.category === category ? { ...b, monthlyLimit } : b))
        : [...prev.budgets, { category, monthlyLimit }];
      return { ...prev, budgets: nextBudgets };
    });
    showToast(`Updated ${category} budget to ${formatINR(monthlyLimit)}`);
  };

  const handleDeleteBudget = (category: ExpenseCategory) => {
    setState((prev) => ({
      ...prev,
      budgets: prev.budgets.filter((b) => b.category !== category),
    }));
    showToast(`Removed ${category} budget`);
  };

  const handleApplyAllBudgetSuggestions = () => {
    setState((prev) => ({
      ...prev,
      budgets: budgets.map((b) => ({
        category: b.category,
        monthlyLimit: b.suggestedLimit,
      })),
    }));
    showToast('Applied 3-month AI budget targets');
  };

  const handleUpdatePreferences = (patch: Partial<AppPreferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
    if (patch.defaultMonth) {
      setSelectedMonth(patch.defaultMonth);
    }
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `finpilot-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Exported FinPilot JSON backup');
  };

  const handleImportBackup = (rawJson: string): boolean => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<PersistedState>;
      if (!Array.isArray(parsed.transactions) || !parsed.profile) return false;
      setState({
        transactions: parsed.transactions,
        goals: Array.isArray(parsed.goals) ? parsed.goals : INITIAL_GOALS,
        profile: { ...INITIAL_PROFILE, ...parsed.profile },
        budgets: Array.isArray(parsed.budgets) ? parsed.budgets : INITIAL_BUDGETS,
        preferences: { ...INITIAL_PREFERENCES, ...(parsed.preferences ?? {}) },
        recurringStatus: parsed.recurringStatus ?? {},
        recurringPaid: parsed.recurringPaid ?? {},
        manualRecurring: Array.isArray(parsed.manualRecurring) ? parsed.manualRecurring : [],
        leakStatuses: parsed.leakStatuses ?? {},
      });
      showToast('Imported FinPilot backup');
      return true;
    } catch {
      return false;
    }
  };

  const handleResetData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      transactions: createInitialTransactions(),
      goals: INITIAL_GOALS,
      profile: INITIAL_PROFILE,
      budgets: INITIAL_BUDGETS,
      preferences: INITIAL_PREFERENCES,
      recurringStatus: {},
      recurringPaid: {},
      manualRecurring: [],
      leakStatuses: {},
    });
    setSelectedMonth(DEFAULT_ANALYSIS_MONTH);
    showToast('Restored original sample data');
  };

  const handleNavigate = (page: NavPage) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLeaksCount = leaks.filter((l) => l.status === 'open').length;
  const upcomingBillsCount = recurring.filter(
    (r) => r.status === 'active' && !r.paidThisCycle && r.group !== 'investment'
  ).length;

  const defaultNewDate =
    selectedMonth === '2027-01' ? '2027-01-01' : `${selectedMonth}-28`;

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900">
      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigate}
        profile={state.profile}
        openLeaksCount={openLeaksCount}
        upcomingBillsCount={upcomingBillsCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onResetData={handleResetData}
      />

      <div className="lg:pl-[252px] flex min-h-screen flex-col">
        <TopBar
          activePage={activePage}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenAddTransaction={() => setAddModalOpen(true)}
          onNavigateHome={() => handleNavigate('overview')}
        />

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {activePage === 'overview' && (
            <OverviewPage
              profile={state.profile}
              selectedMonth={selectedMonth}
              availableMonths={availableMonths}
              onSelectMonth={setSelectedMonth}
              summaries={summaries}
              categories={categories}
              transactions={state.transactions}
              recurring={recurring}
              safeToSpend={safeToSpend}
              weather={weather}
              leaks={leaks}
              budgets={budgets}
              onNavigate={handleNavigate}
              onFilterByCategory={handleFilterByCategory}
              onToggleBillPaid={handleToggleBillPaid}
            />
          )}

          {activePage === 'transactions' && (
            <TransactionsPage
              transactions={state.transactions}
              summaries={summaries}
              availableMonths={availableMonths}
              selectedMonth={selectedMonth}
              onSelectMonth={setSelectedMonth}
              initialCategoryFilter={txCategoryJump}
              onClearInitialCategory={clearInitialCategory}
              onUpdateCategory={handleUpdateCategory}
              onDeleteTransaction={handleDeleteTransaction}
              onOpenAddTransaction={() => setAddModalOpen(true)}
            />
          )}

          {activePage === 'budgets' && (
            <SmartBudgetsPage
              budgets={budgets}
              selectedMonth={selectedMonth}
              availableMonths={availableMonths}
              warningThresholdPct={state.preferences.warningThresholdPct}
              onSelectMonth={setSelectedMonth}
              onUpdateBudget={handleUpdateBudget}
              onDeleteBudget={handleDeleteBudget}
              onApplyAllSuggestions={handleApplyAllBudgetSuggestions}
              onFilterByCategory={handleFilterByCategory}
            />
          )}

          {activePage === 'bills' && (
            <BillsPage
              recurring={recurring}
              onUpdateStatus={handleUpdateRecurringStatus}
              onTogglePaid={handleToggleBillPaid}
              onAddManual={handleAddManualRecurring}
            />
          )}

          {activePage === 'safe-to-spend' && (
            <SafeToSpendPage
              profile={state.profile}
              safeToSpend={safeToSpend}
              onUpdateProfile={handleUpdateProfile}
            />
          )}

          {activePage === 'goals' && (
            <GoalsPage
              goals={state.goals}
              onAddGoal={handleAddGoal}
              onUpdateGoal={handleUpdateGoal}
              onDeleteGoal={handleDeleteGoal}
              onContribute={handleContributeGoal}
            />
          )}

          {activePage === 'weather' && (
            <MoneyWeatherPage weather={weather} onNavigate={handleNavigate} />
          )}

          {activePage === 'simulator' && (
            <SimulatorPage
              profile={state.profile}
              summaries={summaries}
              goals={state.goals}
            />
          )}

          {activePage === 'leaks' && (
            <LeaksPage leaks={leaks} onUpdateLeakStatus={handleUpdateLeakStatus} />
          )}

          {activePage === 'assistant' && (
            <AssistantPage
              context={{
                transactions: state.transactions,
                summaries,
                selectedMonth,
                profile: state.profile,
                recurring,
                goals: state.goals,
                leaks,
                weather,
                safeToSpend,
                budgets,
              }}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'settings' && (
            <SettingsPage
              profile={state.profile}
              preferences={state.preferences}
              availableMonths={availableMonths}
              transactions={state.transactions}
              onUpdateProfile={handleUpdateProfile}
              onUpdatePreferences={handleUpdatePreferences}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onResetData={handleResetData}
            />
          )}
        </main>
      </div>

      <AddTransactionModal
        open={addModalOpen}
        defaultDate={defaultNewDate}
        autoCategorizeEnabled={state.preferences.autoCategorizeEnabled}
        onClose={() => setAddModalOpen(false)}
        onAdd={handleAddTransaction}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-lg bg-slate-900 px-4 py-2.5 text-[13px] font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
