import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Check, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { BudgetProgress, ExpenseCategory } from '../types/finance';
import { EXPENSE_CATEGORIES } from '../utils/categorizer';
import { formatINR, formatINRCompact, formatMonthLabel, formatPct } from '../utils/format';

interface SmartBudgetsPageProps {
  budgets: BudgetProgress[];
  selectedMonth: string;
  availableMonths: string[];
  warningThresholdPct: number;
  onSelectMonth: (mk: string) => void;
  onUpdateBudget: (category: ExpenseCategory, monthlyLimit: number) => void;
  onDeleteBudget: (category: ExpenseCategory) => void;
  onApplyAllSuggestions: () => void;
  onFilterByCategory: (category: ExpenseCategory) => void;
}

export const SmartBudgetsPage: React.FC<SmartBudgetsPageProps> = ({
  budgets,
  selectedMonth,
  availableMonths,
  warningThresholdPct,
  onSelectMonth,
  onUpdateBudget,
  onDeleteBudget,
  onApplyAllSuggestions,
  onFilterByCategory,
}) => {
  const [editingCat, setEditingCat] = useState<ExpenseCategory | null>(null);
  const [editValue, setEditValue] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newCategory, setNewCategory] = useState<ExpenseCategory>('Other');
  const [newLimit, setNewLimit] = useState('5000');

  const totalBudget = budgets.reduce((s, b) => s + b.monthlyLimit, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const totalRemaining = totalBudget - totalSpent;
  const overallPct = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  const overCount = budgets.filter((b) => b.status === 'Over budget').length;
  const nearCount = budgets.filter((b) => b.status === 'Near limit').length;
  const hasSuggestionsDiff = budgets.some(
    (b) => Math.abs(b.suggestedLimit - b.monthlyLimit) >= 500
  );

  const existingCategories = new Set(budgets.map((b) => b.category));
  const addableCategories = EXPENSE_CATEGORIES.filter(
    (c) => c !== 'Investments & SIP' && !existingCategories.has(c)
  );

  const chartData = budgets.slice(0, 8).map((b) => ({
    name: b.category.split(' ')[0],
    fullCategory: b.category,
    Actual: b.spent,
    Budget: b.monthlyLimit,
  }));

  const startEdit = (b: BudgetProgress) => {
    setEditingCat(b.category);
    setEditValue(String(b.monthlyLimit));
  };

  const commitEdit = (cat: ExpenseCategory) => {
    const val = Math.round(Number(editValue) || 0);
    if (val >= 500) {
      onUpdateBudget(cat, val);
    }
    setEditingCat(null);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const limit = Math.round(Number(newLimit) || 0);
    if (limit < 500) return;
    onUpdateBudget(newCategory, limit);
    setShowAdd(false);
    setNewLimit('5000');
  };

  const openAddModal = () => {
    if (addableCategories.length > 0) {
      setNewCategory(addableCategories[0]);
    }
    setShowAdd(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[26px] font-bold tracking-tight text-slate-900">
            Smart Budgets
          </h1>
          <p className="mt-1 text-[14px] text-slate-500">
            Adaptive monthly category limits calibrated from your 3-month spending history. Alerts trigger at {warningThresholdPct}%.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            aria-label="Budget period"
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

          {hasSuggestionsDiff && (
            <button
              type="button"
              onClick={onApplyAllSuggestions}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-[13px] font-medium text-emerald-800 hover:bg-emerald-100 transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Apply AI targets</span>
            </button>
          )}

          {addableCategories.length > 0 && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#065F46] transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add category</span>
            </button>
          )}
        </div>
      </div>

      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200">
        <div className="bg-white p-5">
          <p className="text-[13px] text-slate-500">Total Monthly Budget</p>
          <p className="num mt-1.5 text-[24px] font-semibold text-slate-900">
            {formatINR(totalBudget)}
          </p>
          <p className="mt-1 text-[12px] text-slate-500">
            Across {budgets.length} tracked categories
          </p>
        </div>

        <div className="bg-white p-5">
          <p className="text-[13px] text-slate-500">
            Spent · {formatMonthLabel(selectedMonth)}
          </p>
          <p className="num mt-1.5 text-[24px] font-semibold text-slate-900">
            {formatINR(totalSpent)}
          </p>
          <p className="mt-1 text-[12px] text-slate-500">
            <span className="num font-medium text-slate-700">{formatPct(overallPct)}</span> of total budget
          </p>
        </div>

        <div className="bg-white p-5">
          <p className="text-[13px] text-slate-500">Remaining Allowance</p>
          <p
            className={`num mt-1.5 text-[24px] font-semibold ${
              totalRemaining >= 0 ? 'text-emerald-700' : 'text-red-600'
            }`}
          >
            {formatINR(totalRemaining)}
          </p>
          <p className="mt-1 text-[12px] text-slate-500">
            {totalRemaining >= 0 ? 'Headroom available this month' : 'Over combined target'}
          </p>
        </div>

        <div className="bg-white p-5">
          <p className="text-[13px] text-slate-500">Budget Health</p>
          <p
            className={`num mt-1.5 text-[24px] font-semibold ${
              overCount > 0 ? 'text-red-600' : nearCount > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {overCount > 0
              ? `${overCount} over`
              : nearCount > 0
              ? `${nearCount} near`
              : 'All clear'}
          </p>
          <p className="mt-1 text-[12px] text-slate-500">
            {overCount} over · {nearCount} near · {budgets.length - overCount - nearCount} on track
          </p>
        </div>
      </section>

      {/* Budget vs Actual Chart */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-[16px] font-semibold text-slate-900">
              Budget vs. Actual Spending
            </h2>
            <p className="text-[13px] text-slate-500">
              {formatMonthLabel(selectedMonth, true)} · Top {chartData.length} categories by utilization
            </p>
          </div>
          <div className="flex items-center gap-4 text-[12px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#CBD5E1]" />
              Budget Limit
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#047857]" />
              Actual Spend
            </span>
          </div>
        </div>

        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 6, right: 8, left: -8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF2F6" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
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
                labelFormatter={(_, payload) =>
                  String(payload?.[0]?.payload?.fullCategory ?? '')
                }
                formatter={(value, name) => [
                  formatINR(Number(value ?? 0)),
                  String(name),
                ]}
              />
              <Bar dataKey="Budget" fill="#CBD5E1" radius={[4, 4, 0, 0]} maxBarSize={26} />
              <Bar dataKey="Actual" fill="#047857" radius={[4, 4, 0, 0]} maxBarSize={26} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Category Budgets List */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4 flex items-center justify-between gap-4">
          <h2 className="font-display text-[16px] font-semibold text-slate-900">
            Category limits
          </h2>
          <p className="text-[12px] text-slate-500">
            Click edit to adjust limits or adopt the 3-month AI suggestion
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          {budgets.map((b) => {
            const barWidth = Math.min(100, Math.max(0, b.utilizationPct));
            const isEditing = editingCat === b.category;
            const statusTone =
              b.status === 'Over budget'
                ? 'text-red-600'
                : b.status === 'Near limit'
                ? 'text-amber-700'
                : 'text-emerald-700';
            const barColor =
              b.status === 'Over budget'
                ? 'bg-red-600'
                : b.status === 'Near limit'
                ? 'bg-amber-500'
                : 'bg-[#047857]';
            const showSuggestion = Math.abs(b.suggestedLimit - b.monthlyLimit) >= 500;

            return (
              <div
                key={b.category}
                className="px-6 py-4 hover:bg-slate-50/50 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: b.color }}
                      />
                      <button
                        type="button"
                        onClick={() => onFilterByCategory(b.category)}
                        className="font-medium text-[14px] text-slate-900 hover:text-emerald-700 transition-colors"
                      >
                        {b.category}
                      </button>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className={`text-[12px] font-medium ${statusTone}`}>
                        {b.status}
                      </span>
                      <span className="text-slate-300 hidden sm:inline" aria-hidden="true">·</span>
                      <span className="text-[12px] text-slate-500 hidden sm:inline">
                        3-mo avg <span className="num">{formatINR(b.threeMonthAvg)}</span>
                      </span>
                    </div>

                    <div className="mt-2.5 h-2 w-full max-w-2xl overflow-hidden rounded-full bg-slate-100">
                      <div
                        style={{ width: `${barWidth}%` }}
                        className={`h-full transition-all duration-300 ${barColor}`}
                      />
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-slate-500">
                      <span>
                        <span className="num font-medium text-slate-900">{formatINR(b.spent)}</span>{' '}
                        of <span className="num">{formatINR(b.monthlyLimit)}</span> ({formatPct(b.utilizationPct)})
                      </span>
                      <span>
                        {b.remaining >= 0 ? (
                          <>
                            <span className="num font-medium text-emerald-700">{formatINR(b.remaining)}</span> remaining
                          </>
                        ) : (
                          <>
                            <span className="num font-medium text-red-600">{formatINR(Math.abs(b.remaining))}</span> over limit
                          </>
                        )}
                      </span>
                      {showSuggestion && !isEditing && (
                        <button
                          type="button"
                          onClick={() => onUpdateBudget(b.category, b.suggestedLimit)}
                          className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:text-emerald-800 underline underline-offset-2"
                        >
                          Use AI target: <span className="num">{formatINR(b.suggestedLimit)}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          commitEdit(b.category);
                        }}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          type="number"
                          min="500"
                          step="100"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          autoFocus
                          aria-label={`Monthly budget for ${b.category}`}
                          className="num w-28 rounded-md border border-emerald-600 bg-white px-2.5 py-1.5 text-[13px] text-slate-900 focus:outline-none"
                        />
                        <button
                          type="submit"
                          aria-label="Save budget"
                          className="flex h-8 w-8 items-center justify-center rounded-md bg-[#047857] text-white hover:bg-[#065F46]"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCat(null)}
                          aria-label="Cancel edit"
                          className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:bg-slate-100"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => startEdit(b)}
                          aria-label={`Edit ${b.category} budget`}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onFilterByCategory(b.category)}
                          aria-label={`View ${b.category} transactions`}
                          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[12px] font-medium text-emerald-700 hover:bg-emerald-50 transition-colors"
                        >
                          <span>Entries</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBudget(b.category)}
                          aria-label={`Remove ${b.category} budget`}
                          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Add Budget Category Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setShowAdd(false)} />
          <div className="relative w-full max-w-sm rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="font-display text-[17px] font-semibold text-slate-900">
                Add category budget
              </h2>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-6 space-y-4">
              <div>
                <label className="block text-[13px] font-medium text-slate-700 mb-1">
                  Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as ExpenseCategory)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[14px] focus:border-emerald-600 focus:outline-none"
                >
                  {addableCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[13px] font-medium text-slate-700 mb-1">
                  Monthly limit (₹)
                </label>
                <input
                  type="number"
                  required
                  min="500"
                  step="100"
                  value={newLimit}
                  onChange={(e) => setNewLimit(e.target.value)}
                  className="num w-full rounded-lg border border-slate-200 px-3 py-2 text-[14px] focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#047857] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#065F46]"
                >
                  Save budget
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
