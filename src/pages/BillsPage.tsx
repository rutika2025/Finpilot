import React, { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import {
  ExpenseCategory,
  PaymentMethod,
  RecurringGroup,
  RecurringItem,
  RecurringStatus,
} from '../types/finance';
import { formatDateShort, formatINR } from '../utils/format';

interface BillsPageProps {
  recurring: RecurringItem[];
  onUpdateStatus: (id: string, status: RecurringStatus) => void;
  onTogglePaid: (id: string) => void;
  onAddManual: (item: Omit<RecurringItem, 'id' | 'occurrences' | 'priceCreepDelta' | 'lastPaidDate' | 'isManual'>) => void;
}

type FilterTab = 'all' | 'subscription' | 'utility' | 'investment' | 'flagged';

export const BillsPage: React.FC<BillsPageProps> = ({
  recurring,
  onUpdateStatus,
  onTogglePaid,
  onAddManual,
}) => {
  const [tab, setTab] = useState<FilterTab>('all');
  const [viewMode, setViewMode] = useState<'list' | 'radar'>('radar');
  const [showAdd, setShowAdd] = useState(false);
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDay, setDueDay] = useState('15');
  const [group, setGroup] = useState<RecurringGroup>('subscription');
  const [method, setMethod] = useState<PaymentMethod>('Auto-Debit');

  const activeNonInv = recurring.filter((r) => r.status === 'active' && r.group !== 'investment');
  const activeSubs = recurring.filter((r) => r.status === 'active' && r.group === 'subscription');
  const pausedOrCancel = recurring.filter((r) => r.status !== 'active');

  const monthlyFixed = activeNonInv.reduce((s, r) => s + r.amount, 0);
  const monthlySubs = activeSubs.reduce((s, r) => s + r.amount, 0);
  const potentialSavings = pausedOrCancel.reduce((s, r) => s + r.amount, 0);

  const filtered = recurring.filter((r) => {
    if (tab === 'all') return true;
    if (tab === 'flagged') return r.status !== 'active' || r.priceCreepDelta > 0;
    return r.group === tab;
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    const day = Math.max(1, Math.min(28, Number(dueDay) || 15));
    if (!merchant.trim() || !Number.isFinite(num) || num <= 0) return;

    const category: ExpenseCategory =
      group === 'subscription'
        ? 'Subscriptions'
        : group === 'investment'
        ? 'Investments & SIP'
        : 'Utilities & Bills';

    onAddManual({
      merchant: merchant.trim(),
      category,
      group,
      amount: Math.round(num),
      cadence: 'Monthly',
      dueDay: day,
      nextDueDate: `2027-01-${String(day).padStart(2, '0')}`,
      paymentMethod: method,
      status: 'active',
      paidThisCycle: false,
    });

    setMerchant('');
    setAmount('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[26px] font-bold tracking-tight text-slate-900">
            Bill Radar
          </h1>
          <p className="mt-1 text-[14px] text-slate-500">
            Scan upcoming bills, auto-detected subscriptions, and silent price hikes across your billing cycle.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="inline-flex rounded-lg bg-slate-200/70 p-1">
            <button
              type="button"
              onClick={() => setViewMode('radar')}
              className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                viewMode === 'radar'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Timeline
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                viewMode === 'list'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Table
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-[13px] font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add bill</span>
          </button>
        </div>
      </div>

      {/* Summary strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200">
        <div className="bg-white p-5">
          <p className="text-[13px] text-slate-500">Monthly Fixed Bills</p>
          <p className="num mt-1.5 text-[24px] font-semibold text-slate-900">
            {formatINR(monthlyFixed)}
          </p>
          <p className="mt-1 text-[12px] text-slate-500">
            {activeNonInv.length} active commitments
          </p>
        </div>

        <div className="bg-white p-5">
          <p className="text-[13px] text-slate-500">Active Subscriptions</p>
          <p className="num mt-1.5 text-[24px] font-semibold text-slate-900">
            {formatINR(monthlySubs)}
            <span className="text-[13px] font-normal text-slate-400">/mo</span>
          </p>
          <p className="mt-1 text-[12px] text-slate-500">
            {activeSubs.length} streaming & memberships
          </p>
        </div>

        <div className="bg-white p-5">
          <p className="text-[13px] text-slate-500">Annualized Fixed Total</p>
          <p className="num mt-1.5 text-[24px] font-semibold text-slate-900">
            {formatINR(monthlyFixed * 12)}
          </p>
          <p className="mt-1 text-[12px] text-slate-500">Excludes SIP investments</p>
        </div>

        <div className="bg-white p-5">
          <p className="text-[13px] text-slate-500">Freed via Paused / Flagged</p>
          <p className="num mt-1.5 text-[24px] font-semibold text-emerald-700">
            {formatINR(potentialSavings)}
            <span className="text-[13px] font-normal text-slate-400">/mo</span>
          </p>
          <p className="mt-1 text-[12px] text-slate-500">
            {formatINR(potentialSavings * 12)} saved annually
          </p>
        </div>
      </section>

      {/* Price Hike Radar Notice */}
      {(() => {
        const hiked = recurring.filter((r) => r.status === 'active' && r.priceCreepDelta > 0);
        if (hiked.length === 0) return null;
        const totalCreep = hiked.reduce((s, r) => s + r.priceCreepDelta, 0);
        return (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-amber-50/60 px-5 py-3.5 text-[13px]">
            <p className="text-slate-800">
              <span className="font-semibold text-amber-800">Price Hike Radar:</span>{' '}
              {hiked.map((h) => `${h.merchant} (+${formatINR(h.priceCreepDelta)})`).join(' · ')}
              {' '}added <span className="num font-semibold text-slate-900">{formatINR(totalCreep)}/mo</span> ({formatINR(totalCreep * 12)}/yr) vs. prior average.
            </p>
            <button
              type="button"
              onClick={() => setTab('flagged')}
              className="text-[13px] font-medium text-amber-800 hover:text-amber-900 underline underline-offset-2 whitespace-nowrap self-start sm:self-auto"
            >
              Review flagged
            </button>
          </div>
        );
      })()}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1 self-start w-fit">
        {(
          [
            ['all', 'All'],
            ['subscription', 'Subscriptions'],
            ['utility', 'Utilities & Rent'],
            ['investment', 'Investments & SIP'],
            ['flagged', 'Price hikes & Flagged'],
          ] as [FilterTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
              tab === id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Radar Timeline View */}
      {viewMode === 'radar' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              title: 'Days 1–10 · Early cycle',
              items: filtered.filter((r) => !r.paidThisCycle && r.dueDay <= 10),
            },
            {
              title: 'Days 11–20 · Mid cycle',
              items: filtered.filter((r) => !r.paidThisCycle && r.dueDay > 10 && r.dueDay <= 20),
            },
            {
              title: 'Days 21–31 · Late cycle',
              items: filtered.filter((r) => !r.paidThisCycle && r.dueDay > 20),
            },
          ].map((bucket) => {
            const bucketSum = bucket.items
              .filter((i) => i.status === 'active')
              .reduce((s, i) => s + i.amount, 0);
            return (
              <section
                key={bucket.title}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-slate-100">
                  <h2 className="text-[13px] font-semibold text-slate-900">{bucket.title}</h2>
                  <span className="num text-[13px] font-medium text-slate-600">
                    {formatINR(bucketSum)}
                  </span>
                </div>

                {bucket.items.length === 0 ? (
                  <p className="py-8 text-center text-[12px] text-slate-400">
                    No unpaid bills in this window
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 mt-1">
                    {bucket.items.map((item) => (
                      <li key={item.id} className="py-3 first:pt-2 last:pb-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p
                              className={`truncate text-[14px] font-medium ${
                                item.status !== 'active'
                                  ? 'text-slate-400 line-through'
                                  : 'text-slate-900'
                              }`}
                            >
                              {item.merchant}
                            </p>
                            <p className="text-[12px] text-slate-500 mt-0.5">
                              Due {formatDateShort(item.nextDueDate)} · {item.paymentMethod}
                            </p>
                            {item.priceCreepDelta > 0 && (
                              <p className="text-[12px] font-medium text-amber-700 mt-0.5">
                                Up {formatINR(item.priceCreepDelta)} vs avg
                              </p>
                            )}
                          </div>
                          <span className="num text-[14px] font-semibold text-slate-900 shrink-0">
                            {formatINR(item.amount)}
                          </span>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <select
                            aria-label={`Status for ${item.merchant}`}
                            value={item.status}
                            onChange={(e) => onUpdateStatus(item.id, e.target.value as RecurringStatus)}
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 focus:border-emerald-600 focus:outline-none"
                          >
                            <option value="active">Active</option>
                            <option value="paused">Paused</option>
                            <option value="cancel">Flag cancel</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => onTogglePaid(item.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                          >
                            <Check className="w-3 h-3" />
                            <span>Mark paid</span>
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Recurring Table (always shown in Table mode, and shows Paid / full ledger summary below Timeline) */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {viewMode === 'radar' && (
          <div className="border-b border-slate-100 px-5 py-3.5 flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-slate-900">
              All recurring commitments ({filtered.length})
            </h2>
            <span className="text-[12px] text-slate-500">
              Includes paid items for this cycle
            </span>
          </div>
        )}
        {filtered.length === 0 ? (
          <p className="py-14 text-center text-[13px] text-slate-500">
            No recurring items match this filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-medium text-slate-500">
                  <th className="px-5 py-3">Merchant</th>
                  <th className="px-4 py-3">Next due</th>
                  <th className="px-4 py-3 hidden md:table-cell">Detection</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 w-[160px]">Status</th>
                  <th className="px-5 py-3 text-right w-[125px]">This cycle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {filtered.map((item) => (
                  <tr
                    key={item.id}
                    className={`transition-colors ${
                      item.status !== 'active' ? 'bg-slate-50/50 text-slate-500' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <td className="px-5 py-3.5 min-w-[210px]">
                      <p className="font-medium text-slate-900">{item.merchant}</p>
                      <p className="text-[12px] text-slate-500 mt-0.5">
                        {item.category} · {item.paymentMethod}
                        {item.priceCreepDelta > 0 && (
                          <span className="text-amber-700 font-medium">
                            {' '}· Up {formatINR(item.priceCreepDelta)} vs prior avg
                          </span>
                        )}
                      </p>
                    </td>
                    <td className="num px-4 py-3.5 whitespace-nowrap text-slate-700">
                      {formatDateShort(item.nextDueDate)}
                    </td>
                    <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap hidden md:table-cell">
                      {item.isManual ? 'Added manually' : `${item.occurrences} months · ${item.cadence}`}
                    </td>
                    <td className="num px-4 py-3.5 text-right font-medium text-slate-900 whitespace-nowrap">
                      {formatINR(item.amount)}
                      <span className="block text-[11px] font-normal text-slate-400">
                        {formatINR(item.amount * 12)}/yr
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`Status for ${item.merchant}`}
                        value={item.status}
                        onChange={(e) => onUpdateStatus(item.id, e.target.value as RecurringStatus)}
                        className={`rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-medium focus:border-emerald-600 focus:outline-none ${
                          item.status === 'active'
                            ? 'text-slate-800'
                            : item.status === 'paused'
                            ? 'text-amber-700'
                            : 'text-red-600'
                        }`}
                      >
                        <option value="active">Active</option>
                        <option value="paused">Paused</option>
                        <option value="cancel">Flag to cancel</option>
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onTogglePaid(item.id)}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap ${
                          item.paidThisCycle
                            ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                            : 'text-slate-700 border border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        {item.paidThisCycle && <Check className="w-3.5 h-3.5" />}
                        <span>{item.paidThisCycle ? 'Paid' : 'Mark paid'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add Manual Recurring Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setShowAdd(false)} />
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="font-display text-[17px] font-semibold text-slate-900">
                Add recurring bill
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
                <label className="block text-[13px] font-medium text-slate-700 mb-1">Name</label>
                <input
                  type="text"
                  required
                  value={merchant}
                  onChange={(e) => setMerchant(e.target.value)}
                  placeholder="e.g. Google One, Term Insurance"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[14px] focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] font-medium text-slate-700 mb-1">Monthly amount (₹)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="999"
                    className="num w-full rounded-lg border border-slate-200 px-3 py-2 text-[14px] focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-slate-700 mb-1">Due day (1–28)</label>
                  <input
                    type="number"
                    min="1"
                    max="28"
                    value={dueDay}
                    onChange={(e) => setDueDay(e.target.value)}
                    className="num w-full rounded-lg border border-slate-200 px-3 py-2 text-[14px] focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] font-medium text-slate-700 mb-1">Type</label>
                  <select
                    value={group}
                    onChange={(e) => setGroup(e.target.value as RecurringGroup)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[14px] focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="subscription">Subscription</option>
                    <option value="utility">Utility / Rent / Bill</option>
                    <option value="investment">Investment / SIP</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-slate-700 mb-1">Method</label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[14px] focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="Auto-Debit">Auto-Debit</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="UPI">UPI</option>
                    <option value="Net Banking">Net Banking</option>
                  </select>
                </div>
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
                  Save bill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
