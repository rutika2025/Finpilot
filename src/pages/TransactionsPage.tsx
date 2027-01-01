import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Search, Trash2 } from 'lucide-react';
import {
  Category,
  MonthlySummary,
  PaymentMethod,
  Transaction,
  TransactionType,
} from '../types/finance';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../utils/categorizer';
import {
  exportTransactionsCSV,
  formatDateShort,
  formatINR,
  formatINRCompact,
  formatMonthLabel,
  formatPct,
  getMonthKey,
} from '../utils/format';

interface TransactionsPageProps {
  transactions: Transaction[];
  summaries: MonthlySummary[];
  availableMonths: string[];
  selectedMonth: string;
  onSelectMonth: (mk: string) => void;
  initialCategoryFilter: string;
  onClearInitialCategory: () => void;
  onUpdateCategory: (id: string, category: Category) => void;
  onDeleteTransaction: (id: string) => void;
  onOpenAddTransaction: () => void;
}

const METHODS: ('All' | PaymentMethod)[] = [
  'All',
  'UPI',
  'Credit Card',
  'Debit Card',
  'Net Banking',
  'Auto-Debit',
];

export const TransactionsPage: React.FC<TransactionsPageProps> = ({
  transactions,
  summaries,
  availableMonths,
  selectedMonth,
  onSelectMonth,
  initialCategoryFilter,
  onClearInitialCategory,
  onUpdateCategory,
  onDeleteTransaction,
  onOpenAddTransaction,
}) => {
  const [viewMode, setViewMode] = useState<'ledger' | 'summary'>('ledger');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCategoryFilter || 'All');
  const [methodFilter, setMethodFilter] = useState<'All' | PaymentMethod>('All');
  const [scopeAllMonths, setScopeAllMonths] = useState(false);

  // Sync external category jump (e.g. clicking donut slice)
  React.useEffect(() => {
    if (initialCategoryFilter) {
      setCategoryFilter(initialCategoryFilter);
      setTypeFilter('expense');
      setScopeAllMonths(false);
      setViewMode('ledger');
      onClearInitialCategory();
    }
  }, [initialCategoryFilter, onClearInitialCategory]);

  const allCategories = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      if (!scopeAllMonths && getMonthKey(t.date) !== selectedMonth) return false;
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
      if (methodFilter !== 'All' && t.paymentMethod !== methodFilter) return false;
      if (q) {
        const hay = `${t.merchant} ${t.description} ${t.category} ${t.note ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, scopeAllMonths, selectedMonth, typeFilter, categoryFilter, methodFilter, search]);

  const totals = useMemo(() => {
    let inflow = 0;
    let outflow = 0;
    for (const t of filtered) {
      if (t.type === 'income') inflow += t.amount;
      else outflow += t.amount;
    }
    return { inflow, outflow, net: inflow - outflow };
  }, [filtered]);

  const hasActiveFilters =
    search.trim() !== '' ||
    typeFilter !== 'all' ||
    categoryFilter !== 'All' ||
    methodFilter !== 'All';

  const clearFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setCategoryFilter('All');
    setMethodFilter('All');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[26px] font-bold tracking-tight text-slate-900">
            Transactions
          </h1>
          <p className="mt-1 text-[14px] text-slate-500">
            Track income and expenses with automatic categorization and monthly summaries.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="inline-flex rounded-lg bg-slate-200/70 p-1">
            <button
              type="button"
              onClick={() => setViewMode('ledger')}
              className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                viewMode === 'ledger'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Ledger
            </button>
            <button
              type="button"
              onClick={() => setViewMode('summary')}
              className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                viewMode === 'summary'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly summary
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              exportTransactionsCSV(
                filtered,
                `finpilot-${scopeAllMonths ? 'all' : selectedMonth}.csv`
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {viewMode === 'summary' ? (
        <div className="space-y-5">
          {/* Monthly Comparison Chart */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-[16px] font-semibold text-slate-900">
              Monthly Income, Living Expenses & SIPs
            </h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Click any row in the summary table below to open its full transaction ledger.
            </p>
            <div className="mt-5 h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summaries} margin={{ top: 6, right: 8, left: -8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF2F6" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748B', fontSize: 12 }}
                    tickFormatter={(v) => formatINRCompact(Number(v))}
                  />
                  <Tooltip
                    cursor={{ fill: '#F8FAFC' }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '10px',
                      fontSize: '13px',
                    }}
                    formatter={(value, name) => [
                      formatINR(Number(value ?? 0)),
                      name === 'income' ? 'Income' : name === 'expenses' ? 'Living Expenses' : 'Investments & SIP',
                    ]}
                  />
                  <Bar dataKey="income" fill="#0F172A" radius={[4, 4, 0, 0]} maxBarSize={24} />
                  <Bar dataKey="expenses" fill="#94A3B8" radius={[4, 4, 0, 0]} maxBarSize={24} />
                  <Bar dataKey="investments" fill="#047857" radius={[4, 4, 0, 0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Monthly Summary Table */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-medium text-slate-500">
                    <th className="px-5 py-3">Month</th>
                    <th className="px-4 py-3 text-right">Income</th>
                    <th className="px-4 py-3 text-right">Living Expenses</th>
                    <th className="px-4 py-3 text-right">SIP & Investments</th>
                    <th className="px-4 py-3 text-right">Net Savings</th>
                    <th className="px-4 py-3 text-right">Savings Rate</th>
                    <th className="px-5 py-3 text-right">Entries</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[13px]">
                  {[...summaries].reverse().map((s) => (
                    <tr
                      key={s.monthKey}
                      onClick={() => {
                        onSelectMonth(s.monthKey);
                        setScopeAllMonths(false);
                        setViewMode('ledger');
                      }}
                      className="cursor-pointer hover:bg-slate-50 transition-colors"
                    >
                      <td className="px-5 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                        {formatMonthLabel(s.monthKey, true)}
                      </td>
                      <td className="num px-4 py-3.5 text-right text-slate-900">
                        {formatINR(s.income)}
                      </td>
                      <td className="num px-4 py-3.5 text-right text-slate-700">
                        {formatINR(s.expenses)}
                      </td>
                      <td className="num px-4 py-3.5 text-right text-emerald-700">
                        {formatINR(s.investments)}
                      </td>
                      <td className="num px-4 py-3.5 text-right font-medium text-slate-900">
                        {formatINR(s.netSavings, true)}
                      </td>
                      <td
                        className={`num px-4 py-3.5 text-right font-medium ${
                          s.savingsRate >= 25
                            ? 'text-emerald-700'
                            : s.savingsRate >= 15
                            ? 'text-amber-700'
                            : 'text-red-600'
                        }`}
                      >
                        {formatPct(s.savingsRate)}
                      </td>
                      <td className="num px-5 py-3.5 text-right text-slate-500">
                        {s.transactionCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-col lg:flex-row gap-3">
              {/* Search */}
              <div className="relative flex-1 min-w-0">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search merchant, description, or category..."
                  aria-label="Search transactions"
                  className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              {/* Type segmented */}
              <div className="inline-flex rounded-lg bg-slate-100 p-1 shrink-0 self-start">
                {(['all', 'expense', 'income'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTypeFilter(t)}
                    className={`rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap ${
                      typeFilter === t
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t === 'all' ? 'All' : t === 'expense' ? 'Expenses' : 'Income'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Filter by month"
                value={scopeAllMonths ? 'ALL' : selectedMonth}
                onChange={(e) => {
                  if (e.target.value === 'ALL') {
                    setScopeAllMonths(true);
                  } else {
                    setScopeAllMonths(false);
                    onSelectMonth(e.target.value);
                  }
                }}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[13px] text-slate-800 focus:border-emerald-600 focus:outline-none"
              >
                <option value="ALL">All months</option>
                {availableMonths.map((mk) => (
                  <option key={mk} value={mk}>
                    {formatMonthLabel(mk, true)}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[13px] text-slate-800 focus:border-emerald-600 focus:outline-none"
              >
                <option value="All">All categories</option>
                {allCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by payment method"
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value as 'All' | PaymentMethod)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[13px] text-slate-800 focus:border-emerald-600 focus:outline-none"
              >
                {METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m === 'All' ? 'All payment methods' : m}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-[13px] font-medium text-emerald-700 hover:text-emerald-800 px-2 py-1"
                >
                  Clear filters
                </button>
              )}

              <div className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-slate-500">
                <span>
                  <span className="num font-medium text-slate-900">{filtered.length}</span> entries
                </span>
                <span>
                  In{' '}
                  <span className="num font-medium text-emerald-700">
                    {formatINR(totals.inflow)}
                  </span>
                </span>
                <span>
                  Out{' '}
                  <span className="num font-medium text-slate-900">
                    {formatINR(totals.outflow)}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Ledger Table */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <p className="font-display text-[16px] font-semibold text-slate-900">
                  No matching transactions
                </p>
                <p className="mt-1 max-w-sm text-[13px] text-slate-500">
                  Adjust your filters or add a new transaction — FinPilot will categorize it automatically.
                </p>
                <div className="mt-4 flex items-center gap-2.5">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      Clear filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onOpenAddTransaction}
                    className="rounded-lg bg-[#047857] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#065F46] transition-colors"
                  >
                    Add transaction
                  </button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-medium text-slate-500">
                      <th className="px-5 py-3 w-[108px]">Date</th>
                      <th className="px-4 py-3">Description</th>
                      <th className="px-4 py-3 w-[195px]">Category</th>
                      <th className="px-4 py-3 w-[130px] hidden sm:table-cell">Method</th>
                      <th className="px-4 py-3 text-right w-[130px]">Amount</th>
                      <th className="px-4 py-3 text-right w-[52px]">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[13px]">
                    {filtered.map((t) => {
                      const opts = t.type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
                      return (
                        <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="num px-5 py-3 text-slate-500 whitespace-nowrap">
                            {formatDateShort(t.date)}
                          </td>
                          <td className="px-4 py-3 min-w-[200px]">
                            <p className="font-medium text-slate-900 leading-snug">
                              {t.merchant}
                            </p>
                            <p className="text-[12px] text-slate-500 leading-snug">
                              {t.description}
                              {t.autoCategorized ? ' · Auto' : ''}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <select
                              aria-label={`Category for ${t.description}`}
                              value={t.category}
                              onChange={(e) => onUpdateCategory(t.id, e.target.value as Category)}
                              className="w-full rounded-md border border-transparent bg-transparent py-1 pr-2 text-[13px] text-slate-700 hover:border-slate-200 hover:bg-white focus:border-emerald-600 focus:bg-white focus:outline-none"
                            >
                              {opts.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3 text-slate-500 whitespace-nowrap hidden sm:table-cell">
                            {t.paymentMethod}
                          </td>
                          <td
                            className={`num px-4 py-3 text-right font-medium whitespace-nowrap ${
                              t.type === 'income' ? 'text-emerald-700' : 'text-slate-900'
                            }`}
                          >
                            {t.type === 'income' ? `+${formatINR(t.amount)}` : `-${formatINR(t.amount)}`}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => onDeleteTransaction(t.id)}
                              aria-label={`Delete ${t.description}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
