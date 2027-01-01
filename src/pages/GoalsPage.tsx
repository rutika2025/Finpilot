import React, { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { SavingsGoal } from '../types/finance';
import { CURRENT_MONTH_KEY } from '../utils/finance';
import {
  addMonthsToKey,
  formatINR,
  formatMonthLabel,
  formatPct,
  monthsBetween,
} from '../utils/format';

interface GoalsPageProps {
  goals: SavingsGoal[];
  onAddGoal: (goal: Omit<SavingsGoal, 'id'>) => void;
  onUpdateGoal: (id: string, patch: Partial<SavingsGoal>) => void;
  onDeleteGoal: (id: string) => void;
  onContribute: (id: string, amount: number, deductFromBalance: boolean) => void;
}

export const GoalsPage: React.FC<GoalsPageProps> = ({
  goals,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
  onContribute,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);
  const [contribGoal, setContribGoal] = useState<SavingsGoal | null>(null);
  const [contribAmt, setContribAmt] = useState('5000');
  const [deductBalance, setDeductBalance] = useState(true);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Personal');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [monthlyContribution, setMonthlyContribution] = useState('');
  const [targetDate, setTargetDate] = useState('2028-01');

  const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
  const monthlyTotal = goals.reduce((s, g) => s + g.monthlyContribution, 0);
  const overallPct = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

  const openCreate = () => {
    setEditing(null);
    setName('');
    setCategory('Personal');
    setTargetAmount('200000');
    setCurrentAmount('0');
    setMonthlyContribution('10000');
    setTargetDate('2028-06');
    setModalOpen(true);
  };

  const openEdit = (g: SavingsGoal) => {
    setEditing(g);
    setName(g.name);
    setCategory(g.category);
    setTargetAmount(String(g.targetAmount));
    setCurrentAmount(String(g.currentAmount));
    setMonthlyContribution(String(g.monthlyContribution));
    setTargetDate(g.targetDate);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const tAmt = Math.max(1000, Number(targetAmount) || 0);
    const cAmt = Math.max(0, Number(currentAmount) || 0);
    const mAmt = Math.max(0, Number(monthlyContribution) || 0);
    if (!name.trim()) return;

    const payload = {
      name: name.trim(),
      category: category.trim() || 'Personal',
      targetAmount: Math.round(tAmt),
      currentAmount: Math.round(cAmt),
      monthlyContribution: Math.round(mAmt),
      targetDate,
    };

    if (editing) {
      onUpdateGoal(editing.id, payload);
    } else {
      onAddGoal(payload);
    }
    setModalOpen(false);
  };

  const handleContributeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribGoal) return;
    const amt = Math.round(Number(contribAmt) || 0);
    if (amt <= 0) return;
    onContribute(contribGoal.id, amt, deductBalance);
    setContribGoal(null);
    setContribAmt('5000');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[26px] font-bold tracking-tight text-slate-900">
            Savings Goals
          </h1>
          <p className="mt-1 text-[14px] text-slate-500">
            Track milestones with live projected completion dates and direct monthly allocations.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#065F46] transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New goal</span>
        </button>
      </div>

      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200">
        <div className="bg-white p-5">
          <p className="text-[13px] text-slate-500">Total Saved</p>
          <p className="num mt-1.5 text-[24px] font-semibold text-emerald-700">
            {formatINR(totalSaved)}
          </p>
          <p className="mt-1 text-[12px] text-slate-500">Across {goals.length} active goals</p>
        </div>

        <div className="bg-white p-5">
          <p className="text-[13px] text-slate-500">Combined Target</p>
          <p className="num mt-1.5 text-[24px] font-semibold text-slate-900">
            {formatINR(totalTarget)}
          </p>
          <p className="mt-1 text-[12px] text-slate-500">
            <span className="num">{formatINR(Math.max(0, totalTarget - totalSaved))}</span> remaining
          </p>
        </div>

        <div className="bg-white p-5">
          <p className="text-[13px] text-slate-500">Monthly Allocation</p>
          <p className="num mt-1.5 text-[24px] font-semibold text-slate-900">
            {formatINR(monthlyTotal)}
          </p>
          <p className="mt-1 text-[12px] text-slate-500">Reserved in Safe-to-Spend</p>
        </div>

        <div className="bg-white p-5">
          <p className="text-[13px] text-slate-500">Overall Completion</p>
          <p className="num mt-1.5 text-[24px] font-semibold text-slate-900">
            {formatPct(overallPct)}
          </p>
          <p className="mt-1 text-[12px] text-slate-500">Weighted across all goals</p>
        </div>
      </section>

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
          <p className="font-display text-[16px] font-semibold text-slate-900">
            No savings goals yet
          </p>
          <p className="mt-1 text-[13px] text-slate-500">
            Create your first goal to reserve monthly contributions automatically.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 rounded-lg bg-[#047857] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#065F46]"
          >
            Create first goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {goals.map((g) => {
            const pct = Math.min(100, (g.currentAmount / Math.max(1, g.targetAmount)) * 100);
            const remaining = Math.max(0, g.targetAmount - g.currentAmount);
            const isComplete = remaining === 0;
            const monthsNeeded =
              !isComplete && g.monthlyContribution > 0
                ? Math.ceil(remaining / g.monthlyContribution)
                : isComplete
                ? 0
                : null;
            const projectedKey =
              monthsNeeded !== null ? addMonthsToKey(CURRENT_MONTH_KEY, monthsNeeded) : null;
            const monthsToTarget = monthsBetween(CURRENT_MONTH_KEY, g.targetDate);
            const onTrack =
              isComplete || (monthsNeeded !== null && monthsNeeded <= Math.max(0, monthsToTarget));

            return (
              <article
                key={g.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[12px] text-slate-500">
                        {g.category} · Target {formatMonthLabel(g.targetDate)}
                      </p>
                      <h2 className="mt-1 font-display text-[18px] font-semibold text-slate-900">
                        {g.name}
                      </h2>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(g)}
                        aria-label={`Edit ${g.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteGoal(g.id)}
                        aria-label={`Delete ${g.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-5 flex items-baseline justify-between gap-3">
                    <p className="num text-[22px] font-semibold text-slate-900">
                      {formatINR(g.currentAmount)}{' '}
                      <span className="text-[14px] font-normal text-slate-400">
                        / {formatINR(g.targetAmount)}
                      </span>
                    </p>
                    <span className="num text-[14px] font-semibold text-emerald-700">
                      {formatPct(pct)}
                    </span>
                  </div>

                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full transition-all duration-300 ${
                        isComplete ? 'bg-emerald-600' : onTrack ? 'bg-[#047857]' : 'bg-amber-600'
                      }`}
                    />
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-[13px]">
                  <div className="space-y-0.5">
                    <p className="text-slate-700">
                      <span className="num font-medium text-slate-900">
                        {formatINR(g.monthlyContribution)}
                      </span>
                      /mo ·{' '}
                      <span
                        className={`font-medium ${
                          isComplete
                            ? 'text-emerald-700'
                            : onTrack
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {isComplete ? 'Completed' : onTrack ? 'On track' : 'Behind pace'}
                      </span>
                    </p>
                    <p className="text-[12px] text-slate-500">
                      {isComplete
                        ? 'Target reached'
                        : projectedKey
                        ? `Est. completion: ${formatMonthLabel(projectedKey)} (${monthsNeeded} mo) · ${formatINR(remaining)} left`
                        : 'Set a monthly contribution to forecast completion'}
                    </p>
                  </div>

                  {!isComplete && (
                    <button
                      type="button"
                      onClick={() => {
                        setContribGoal(g);
                        setContribAmt(String(Math.min(remaining, Math.max(2000, g.monthlyContribution))));
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-[13px] font-medium text-slate-800 hover:border-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors whitespace-nowrap"
                    >
                      Contribute
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Goal Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setModalOpen(false)} />
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="font-display text-[17px] font-semibold text-slate-900">
                {editing ? 'Edit savings goal' : 'Create savings goal'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] font-medium text-slate-700 mb-1">Goal name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Goa Retreat"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[14px] focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-slate-700 mb-1">Category</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="e.g. Travel"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[14px] focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] font-medium text-slate-700 mb-1">Target amount (₹)</label>
                  <input
                    type="number"
                    required
                    min="1000"
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    className="num w-full rounded-lg border border-slate-200 px-3 py-2 text-[14px] focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-slate-700 mb-1">Saved so far (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={currentAmount}
                    onChange={(e) => setCurrentAmount(e.target.value)}
                    className="num w-full rounded-lg border border-slate-200 px-3 py-2 text-[14px] focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] font-medium text-slate-700 mb-1">Monthly plan (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={monthlyContribution}
                    onChange={(e) => setMonthlyContribution(e.target.value)}
                    className="num w-full rounded-lg border border-slate-200 px-3 py-2 text-[14px] focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-slate-700 mb-1">Target month</label>
                  <input
                    type="month"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="num w-full rounded-lg border border-slate-200 px-3 py-2 text-[14px] focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#047857] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#065F46]"
                >
                  {editing ? 'Save changes' : 'Create goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Contribute Modal */}
      {contribGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setContribGoal(null)} />
          <div className="relative w-full max-w-sm rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="font-display text-[17px] font-semibold text-slate-900">
                Contribute to {contribGoal.name}
              </h2>
              <button
                type="button"
                onClick={() => setContribGoal(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleContributeSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-[13px] font-medium text-slate-700 mb-1">Amount (₹)</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={contribAmt}
                  onChange={(e) => setContribAmt(e.target.value)}
                  className="num w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-[15px] focus:border-emerald-600 focus:outline-none"
                />
                <div className="mt-2 flex gap-1.5">
                  {[2500, 5000, 10000].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setContribAmt(String(v))}
                      className="num rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[12px] text-slate-700 hover:bg-slate-100"
                    >
                      +{formatINR(v)}
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2 text-[13px] text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={deductBalance}
                  onChange={(e) => setDeductBalance(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                />
                Deduct from liquid Safe-to-Spend balance
              </label>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setContribGoal(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#047857] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#065F46]"
                >
                  Add funds
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
