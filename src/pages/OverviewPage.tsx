import React from 'react';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Check } from 'lucide-react';
import {
  AccountProfile,
  BudgetProgress,
  CategoryBreakdown,
  ExpenseCategory,
  MoneyLeak,
  MoneyWeather,
  MonthlySummary,
  NavPage,
  RecurringItem,
  SafeToSpendResult,
  Transaction,
} from '../types/finance';
import {
  formatDateShort,
  formatINR,
  formatINRCompact,
  formatMonthLabel,
  formatPct,
  getMonthKey,
} from '../utils/format';
import { WeatherGlyph } from '../components/WeatherGlyph';

interface OverviewPageProps {
  profile: AccountProfile;
  selectedMonth: string;
  availableMonths: string[];
  onSelectMonth: (monthKey: string) => void;
  summaries: MonthlySummary[];
  categories: CategoryBreakdown[];
  transactions: Transaction[];
  recurring: RecurringItem[];
  safeToSpend: SafeToSpendResult;
  weather: MoneyWeather;
  leaks: MoneyLeak[];
  budgets: BudgetProgress[];
  onNavigate: (page: NavPage) => void;
  onFilterByCategory: (category: ExpenseCategory) => void;
  onToggleBillPaid: (id: string) => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  profile,
  selectedMonth,
  availableMonths,
  onSelectMonth,
  summaries,
  categories,
  transactions,
  recurring,
  safeToSpend,
  weather,
  leaks,
  budgets,
  onNavigate,
  onFilterByCategory,
  onToggleBillPaid,
}) => {
  const currentSummary =
    summaries.find((s) => s.monthKey === selectedMonth) ?? summaries[summaries.length - 1];
  const curIdx = summaries.findIndex((s) => s.monthKey === currentSummary?.monthKey);
  const prevSummary = curIdx > 0 ? summaries[curIdx - 1] : undefined;

  const incomeDelta =
    prevSummary && prevSummary.income > 0 && currentSummary
      ? ((currentSummary.income - prevSummary.income) / prevSummary.income) * 100
      : null;
  const expenseDelta =
    prevSummary && prevSummary.expenses > 0 && currentSummary
      ? ((currentSummary.expenses - prevSummary.expenses) / prevSummary.expenses) * 100
      : null;

  const openLeaks = leaks.filter((l) => l.status === 'open');
  const openLeaksMonthly = openLeaks.reduce((s, l) => s + l.monthlyAmount, 0);

  const monthTransactions = transactions
    .filter((t) => getMonthKey(t.date) === selectedMonth)
    .slice(0, 6);

  const upcomingBills = recurring
    .filter((r) => r.status === 'active' && !r.paidThisCycle)
    .slice(0, 5);

  // Allocation bar shares for Safe-to-Spend
  const poolTotal = Math.max(1, safeToSpend.liquidBalance + safeToSpend.expectedIncome);
  const billsPct = Math.min(100, (safeToSpend.upcomingBills / poolTotal) * 100);
  const goalsPct = Math.min(100 - billsPct, (safeToSpend.goalAllocations / poolTotal) * 100);
  const bufferPct = Math.min(100 - billsPct - goalsPct, (safeToSpend.safetyBuffer / poolTotal) * 100);
  const safePct = Math.max(0, 100 - billsPct - goalsPct - bufferPct);

  const totalCategorySpend = categories.reduce((s, c) => s + c.amount, 0);
  const chartSummaries = summaries.slice(-6);

  const firstName = profile.name.split(' ')[0];

  return (
    <div className="space-y-6">
      {/* Page heading + tagline + month selector */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-[26px] sm:text-[30px] font-bold tracking-tight text-slate-900 leading-tight">
            Good morning, {firstName}
          </h1>
          <p className="mt-1 text-[14px] text-slate-500">
            Don&apos;t just track money. Understand it. Control it. Grow it.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="overview-month" className="text-[13px] text-slate-500 whitespace-nowrap">
            Summary period
          </label>
          <select
            id="overview-month"
            value={selectedMonth}
            onChange={(e) => onSelectMonth(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
          >
            {availableMonths.map((mk) => (
              <option key={mk} value={mk}>
                {formatMonthLabel(mk, true)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Focal Anchor Row: Safe-to-Spend (7) + Money Weather (5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Safe-to-Spend Focal Panel */}
        <section className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[13px] font-medium text-slate-500">
                  Safe-to-Spend · Current cycle ({safeToSpend.daysRemaining} days left)
                </p>
                <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <span
                    className={`num text-[36px] sm:text-[42px] font-semibold tracking-tight leading-none ${
                      safeToSpend.totalSafe >= 0 ? 'text-slate-900' : 'text-red-600'
                    }`}
                  >
                    {formatINR(safeToSpend.totalSafe)}
                  </span>
                  <span className="text-[14px] text-slate-600">
                    <span className="num font-medium text-emerald-700">
                      {formatINR(Math.max(0, safeToSpend.dailySafe))}
                    </span>{' '}
                    per day
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('safe-to-spend')}
                className="inline-flex items-center gap-1 text-[13px] font-medium text-emerald-700 hover:text-emerald-800 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Calculator</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="mt-2.5 text-[13px] text-slate-500">
              Status:{' '}
              <span
                className={`font-medium ${
                  safeToSpend.status === 'Comfortable'
                    ? 'text-emerald-700'
                    : safeToSpend.status === 'Balanced'
                    ? 'text-amber-700'
                    : 'text-red-600'
                }`}
              >
                {safeToSpend.status}
              </span>{' '}
              · Calculated from {formatINR(safeToSpend.liquidBalance)} liquid balance after bills, goals, and buffer.
            </p>
          </div>

          {/* Stacked allocation bar */}
          <div className="mt-6">
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                style={{ width: `${safePct}%` }}
                className="bg-[#047857] transition-all duration-300"
                title={`Safe to spend: ${formatINR(Math.max(0, safeToSpend.totalSafe))}`}
              />
              <div
                style={{ width: `${goalsPct}%` }}
                className="bg-[#0F172A] transition-all duration-300"
                title={`Goals & SIP: ${formatINR(safeToSpend.goalAllocations)}`}
              />
              <div
                style={{ width: `${billsPct}%` }}
                className="bg-[#64748B] transition-all duration-300"
                title={`Upcoming bills: ${formatINR(safeToSpend.upcomingBills)}`}
              />
              <div
                style={{ width: `${bufferPct}%` }}
                className="bg-[#CBD5E1] transition-all duration-300"
                title={`Safety buffer: ${formatINR(safeToSpend.safetyBuffer)}`}
              />
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100 text-[13px]">
              <div>
                <p className="text-slate-500 text-[12px]">Safe to spend</p>
                <p className="num mt-0.5 font-medium text-emerald-800">
                  {formatINR(Math.max(0, safeToSpend.totalSafe))}
                </p>
              </div>
              <div>
                <p className="text-slate-500 text-[12px]">Goals & SIPs</p>
                <p className="num mt-0.5 font-medium text-slate-900">
                  {formatINR(safeToSpend.goalAllocations)}
                </p>
              </div>
              <div>
                <p className="text-slate-500 text-[12px]">Upcoming bills</p>
                <p className="num mt-0.5 font-medium text-slate-700">
                  {formatINR(safeToSpend.upcomingBills)}
                </p>
              </div>
              <div>
                <p className="text-slate-500 text-[12px]">Safety buffer</p>
                <p className="num mt-0.5 font-medium text-slate-500">
                  {formatINR(safeToSpend.safetyBuffer)}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Money Weather Panel */}
        <section className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <p className="text-[13px] font-medium text-slate-500">Money Weather</p>
              <button
                type="button"
                onClick={() => onNavigate('weather')}
                className="inline-flex items-center gap-1 text-[13px] font-medium text-emerald-700 hover:text-emerald-800 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Full report</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-3 flex items-center gap-4">
              <WeatherGlyph condition={weather.condition} size={58} className="shrink-0" />
              <div className="min-w-0">
                <h2 className="font-display text-[22px] font-bold tracking-tight text-slate-900 leading-tight">
                  {weather.condition}
                </h2>
                <p className="mt-0.5 text-[13px] text-slate-500">
                  Health index <span className="num font-semibold text-slate-900">{weather.score}</span> / 100
                </p>
              </div>
            </div>

            <p className="mt-3 text-[13px] text-slate-600 leading-relaxed">
              {weather.headline}.
            </p>
          </div>

          <div className="mt-5 divide-y divide-slate-100 border-t border-slate-100 text-[13px]">
            {weather.factors.slice(0, 3).map((f) => (
              <div key={f.id} className="flex items-center justify-between py-2 first:pt-3 last:pb-0">
                <span className="text-slate-600">{f.label}</span>
                <span className="flex items-center gap-2">
                  <span className="num font-medium text-slate-900">{f.currentValue}</span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span
                    className={`text-[12px] font-medium ${
                      f.status === 'Strong'
                        ? 'text-emerald-700'
                        : f.status === 'Fair'
                        ? 'text-amber-700'
                        : 'text-red-600'
                    }`}
                  >
                    {f.status}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Full-Width 4-Column KPI Strip */}
      <section
        aria-label="Monthly financial summary"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200"
      >
        <div className="bg-white p-5">
          <p className="text-[13px] text-slate-500">
            Income · {currentSummary?.shortLabel}
          </p>
          <p className="num mt-1.5 text-[24px] font-semibold tracking-tight text-slate-900">
            {formatINR(currentSummary?.income ?? 0)}
          </p>
          <p className="mt-1 text-[12px] text-slate-500">
            {incomeDelta !== null ? (
              <>
                <span className={incomeDelta >= 0 ? 'text-emerald-700 font-medium' : 'text-red-600 font-medium'}>
                  {formatPct(incomeDelta, true)}
                </span>{' '}
                vs {prevSummary?.shortLabel}
              </>
            ) : (
              'Baseline month'
            )}
          </p>
        </div>

        <div className="bg-white p-5">
          <p className="text-[13px] text-slate-500">
            Living Expenses · {currentSummary?.shortLabel}
          </p>
          <p className="num mt-1.5 text-[24px] font-semibold tracking-tight text-slate-900">
            {formatINR(currentSummary?.expenses ?? 0)}
          </p>
          <p className="mt-1 text-[12px] text-slate-500">
            {expenseDelta !== null ? (
              <>
                <span className={expenseDelta <= 0 ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                  {formatPct(expenseDelta, true)}
                </span>{' '}
                vs {prevSummary?.shortLabel}
              </>
            ) : (
              'Excludes SIP investments'
            )}
          </p>
        </div>

        <div className="bg-white p-5">
          <p className="text-[13px] text-slate-500">
            Net Savings & SIP · {currentSummary?.shortLabel}
          </p>
          <p className="num mt-1.5 text-[24px] font-semibold tracking-tight text-emerald-700">
            {formatINR(currentSummary?.netSavings ?? 0)}
          </p>
          <p className="mt-1 text-[12px] text-slate-500">
            <span className="num font-medium text-slate-700">
              {formatPct(currentSummary?.savingsRate ?? 0)}
            </span>{' '}
            savings rate · {formatINR(currentSummary?.investments ?? 0)} SIP
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('leaks')}
          className="bg-white p-5 text-left hover:bg-slate-50/70 transition-colors"
        >
          <p className="text-[13px] text-slate-500">Open Money Leaks</p>
          <p
            className={`num mt-1.5 text-[24px] font-semibold tracking-tight ${
              openLeaksMonthly > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {formatINR(openLeaksMonthly)}
            <span className="text-[13px] font-normal text-slate-400">/mo</span>
          </p>
          <p className="mt-1 text-[12px] text-slate-500">
            {openLeaks.length} finding{openLeaks.length === 1 ? '' : 's'} ·{' '}
            <span className="num">{formatINR(openLeaksMonthly * 12)}</span>/yr impact
          </p>
        </button>
      </section>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Income vs Expenses 6-Month Chart */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
            <div>
              <h2 className="font-display text-[16px] font-semibold text-slate-900">
                Income vs. Living Expenses
              </h2>
              <p className="text-[13px] text-slate-500">
                Monthly cash flow and net savings across the last {chartSummaries.length} cycles
              </p>
            </div>
            <div className="flex items-center gap-4 text-[12px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#0F172A]" />
                Income
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#CBD5E1]" />
                Expenses
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-3 bg-[#047857]" />
                Net Savings
              </span>
            </div>
          </div>

          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartSummaries} margin={{ top: 6, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF2F6" />
                <XAxis
                  dataKey="shortLabel"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                />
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
                    boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                  }}
                  formatter={(value, name) => [
                    formatINR(Number(value ?? 0)),
                    name === 'income' ? 'Income' : name === 'expenses' ? 'Living Expenses' : 'Net Savings',
                  ]}
                />
                <Bar dataKey="income" fill="#0F172A" radius={[4, 4, 0, 0]} maxBarSize={26} />
                <Bar dataKey="expenses" fill="#CBD5E1" radius={[4, 4, 0, 0]} maxBarSize={26} />
                <Line
                  type="monotone"
                  dataKey="netSavings"
                  stroke="#047857"
                  strokeWidth={2.4}
                  dot={{ r: 3.5, fill: '#047857', strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Spending by Category Donut */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-[16px] font-semibold text-slate-900">
                Spending by Category
              </h2>
              <p className="text-[13px] text-slate-500">
                {formatMonthLabel(selectedMonth, true)} · Click a category to inspect
              </p>
            </div>
          </div>

          {categories.length === 0 ? (
            <div className="flex h-[260px] items-center justify-center text-[13px] text-slate-500">
              No living expenses recorded in {formatMonthLabel(selectedMonth, true)}.
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-5">
              <div className="relative h-[176px] w-[176px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categories.slice(0, 7)}
                      dataKey="amount"
                      nameKey="category"
                      innerRadius={56}
                      outerRadius={82}
                      paddingAngle={2}
                      stroke="none"
                      onClick={(_, index) => {
                        const target = categories.slice(0, 7)[index];
                        if (target) onFilterByCategory(target.category);
                      }}
                      className="cursor-pointer"
                    >
                      {categories.slice(0, 7).map((entry) => (
                        <Cell key={entry.category} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E2E8F0',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                      formatter={(value) => [formatINR(Number(value ?? 0)), 'Spent']}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[11px] text-slate-500">Total</span>
                  <span className="num text-[15px] font-semibold text-slate-900">
                    {formatINRCompact(totalCategorySpend)}
                  </span>
                </div>
              </div>

              <ul className="w-full flex-1 divide-y divide-slate-100 text-[13px]">
                {categories.slice(0, 6).map((cat) => (
                  <li key={cat.category}>
                    <button
                      type="button"
                      onClick={() => onFilterByCategory(cat.category)}
                      className="flex w-full items-center justify-between gap-2 py-2 text-left hover:text-emerald-700 transition-colors"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="truncate text-slate-700">{cat.category}</span>
                      </span>
                      <span className="flex items-center gap-2.5 shrink-0">
                        <span className="num text-[12px] text-slate-400">
                          {Math.round(cat.share)}%
                        </span>
                        <span className="num font-medium text-slate-900">
                          {formatINR(cat.amount)}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      {/* Bottom Operational Row: Recent Transactions + Upcoming Bills */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="font-display text-[16px] font-semibold text-slate-900">
              Recent Transactions · {formatMonthLabel(selectedMonth)}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="inline-flex items-center gap-1 text-[13px] font-medium text-emerald-700 hover:text-emerald-800 transition-colors whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {monthTransactions.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-slate-500">
              No transactions logged for this month yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {monthTransactions.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-4 py-3 first:pt-1 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium text-slate-900">
                      {t.merchant}
                    </p>
                    <p className="truncate text-[12px] text-slate-500 mt-0.5">
                      {t.category} · {t.paymentMethod} · {formatDateShort(t.date)}
                    </p>
                  </div>
                  <span
                    className={`num text-[14px] font-medium whitespace-nowrap shrink-0 ${
                      t.type === 'income' ? 'text-emerald-700' : 'text-slate-900'
                    }`}
                  >
                    {t.type === 'income' ? `+${formatINR(t.amount)}` : `-${formatINR(t.amount)}`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="font-display text-[16px] font-semibold text-slate-900">
              Upcoming Bills
            </h2>
              <button
                type="button"
                onClick={() => onNavigate('bills')}
                className="inline-flex items-center gap-1 text-[13px] font-medium text-emerald-700 hover:text-emerald-800 transition-colors whitespace-nowrap"
              >
                <span>Bill Radar</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
          </div>

          {upcomingBills.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-slate-500">
              All detected bills for this cycle are marked paid.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingBills.map((bill) => (
                <div
                  key={bill.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium text-slate-900">
                      {bill.merchant}
                    </p>
                    <p className="truncate text-[12px] text-slate-500 mt-0.5">
                      Due {formatDateShort(bill.nextDueDate)} · {bill.paymentMethod}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="num text-[14px] font-medium text-slate-900">
                      {formatINR(bill.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleBillPaid(bill.id)}
                      title="Mark paid for this cycle"
                      aria-label={`Mark ${bill.merchant} as paid`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Compact Smart Budgets Pulse */}
      {budgets.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-[16px] font-semibold text-slate-900">
                Smart Budgets Watchlist · {formatMonthLabel(selectedMonth)}
              </h2>
              <p className="text-[13px] text-slate-500 mt-0.5">
                Top categories closest to their monthly limit
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('budgets')}
              className="inline-flex items-center gap-1 text-[13px] font-medium text-emerald-700 hover:text-emerald-800 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Manage budgets</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {budgets.slice(0, 4).map((b) => {
              const barPct = Math.min(100, Math.max(0, b.utilizationPct));
              const tone =
                b.status === 'Over budget'
                  ? 'text-red-600'
                  : b.status === 'Near limit'
                  ? 'text-amber-700'
                  : 'text-emerald-700';
              const bar =
                b.status === 'Over budget'
                  ? 'bg-red-600'
                  : b.status === 'Near limit'
                  ? 'bg-amber-500'
                  : 'bg-[#047857]';
              return (
                <button
                  key={b.category}
                  type="button"
                  onClick={() => onFilterByCategory(b.category)}
                  className="text-left group"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[13px] font-medium text-slate-800 group-hover:text-emerald-700 transition-colors">
                      {b.category}
                    </span>
                    <span className={`num text-[12px] font-medium shrink-0 ${tone}`}>
                      {Math.round(b.utilizationPct)}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div style={{ width: `${barPct}%` }} className={`h-full ${bar}`} />
                  </div>
                  <p className="num mt-1.5 text-[12px] text-slate-500">
                    {formatINR(b.spent)} / {formatINR(b.monthlyLimit)}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
