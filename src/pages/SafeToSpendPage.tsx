import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RotateCcw } from 'lucide-react';
import { AccountProfile, SafeToSpendResult } from '../types/finance';
import { INITIAL_PROFILE } from '../data/sampleData';
import { formatINR, formatINRCompact } from '../utils/format';

interface SafeToSpendPageProps {
  profile: AccountProfile;
  safeToSpend: SafeToSpendResult;
  onUpdateProfile: (patch: Partial<AccountProfile>) => void;
}

export const SafeToSpendPage: React.FC<SafeToSpendPageProps> = ({
  profile,
  safeToSpend,
  onUpdateProfile,
}) => {
  const [purchaseName, setPurchaseName] = useState('');
  const [purchaseAmount, setPurchaseAmount] = useState('18990');

  const checkAmt = Math.max(0, Number(purchaseAmount) || 0);
  const afterPurchase = safeToSpend.totalSafe - checkAmt;
  const newDaily = afterPurchase / Math.max(1, safeToSpend.daysRemaining);
  const daysConsumed =
    safeToSpend.dailySafe > 0 ? Math.round((checkAmt / safeToSpend.dailySafe) * 10) / 10 : 0;

  const chartData = [
    { name: 'Safe to Spend', value: Math.max(0, safeToSpend.totalSafe), color: '#047857' },
    { name: 'Goals & SIPs', value: safeToSpend.goalAllocations, color: '#0F172A' },
    { name: 'Upcoming Bills', value: safeToSpend.upcomingBills, color: '#64748B' },
    { name: 'Safety Buffer', value: safeToSpend.safetyBuffer, color: '#CBD5E1' },
  ];

  const handleReset = () => {
    onUpdateProfile({
      liquidBalance: INITIAL_PROFILE.liquidBalance,
      expectedRemainingIncome: INITIAL_PROFILE.expectedRemainingIncome,
      safetyBuffer: INITIAL_PROFILE.safetyBuffer,
      cycleDaysRemaining: INITIAL_PROFILE.cycleDaysRemaining,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[26px] font-bold tracking-tight text-slate-900">
            Safe-to-Spend Calculator
          </h1>
          <p className="mt-1 text-[14px] text-slate-500">
            Know exactly what is genuinely free to spend after upcoming bills, savings goals, and your cash buffer are reserved.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset defaults</span>
        </button>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Live Inputs (5) */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div>
            <h2 className="font-display text-[16px] font-semibold text-slate-900">
              Cycle inputs
            </h2>
            <p className="text-[13px] text-slate-500 mt-0.5">
              Adjust your balance or buffer — updates apply across FinPilot.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="sts-balance" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Current liquid bank balance (₹)
              </label>
              <input
                id="sts-balance"
                type="number"
                min="0"
                step="500"
                value={profile.liquidBalance}
                onChange={(e) =>
                  onUpdateProfile({ liquidBalance: Math.max(0, Number(e.target.value) || 0) })
                }
                className="num w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-[14px] text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="sts-income" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Expected remaining income this cycle (₹)
              </label>
              <input
                id="sts-income"
                type="number"
                min="0"
                step="500"
                value={profile.expectedRemainingIncome}
                onChange={(e) =>
                  onUpdateProfile({
                    expectedRemainingIncome: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="num w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-[14px] text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="sts-buffer" className="text-[13px] font-medium text-slate-700">
                  Protected safety buffer
                </label>
                <span className="num text-[13px] font-semibold text-slate-900">
                  {formatINR(profile.safetyBuffer)}
                </span>
              </div>
              <input
                id="sts-buffer"
                type="range"
                min="0"
                max="100000"
                step="2500"
                value={profile.safetyBuffer}
                onChange={(e) => onUpdateProfile({ safetyBuffer: Number(e.target.value) })}
                className="fp-slider"
              />
              <div className="mt-1 flex justify-between text-[11px] text-slate-400 num">
                <span>₹0</span>
                <span>₹50,000</span>
                <span>₹1,00,000</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="sts-days" className="text-[13px] font-medium text-slate-700">
                  Days remaining in cycle
                </label>
                <span className="num text-[13px] font-semibold text-slate-900">
                  {profile.cycleDaysRemaining} days
                </span>
              </div>
              <input
                id="sts-days"
                type="range"
                min="1"
                max="31"
                step="1"
                value={profile.cycleDaysRemaining}
                onChange={(e) => onUpdateProfile({ cycleDaysRemaining: Number(e.target.value) })}
                className="fp-slider"
              />
              <div className="mt-1 flex justify-between text-[11px] text-slate-400 num">
                <span>1 day</span>
                <span>15 days</span>
                <span>31 days</span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-2 text-[13px]">
            <p className="text-[12px] font-medium text-slate-400">
              Auto-synced from your workspace
            </p>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Unpaid upcoming bills</span>
              <span className="num font-medium text-slate-900">
                {formatINR(safeToSpend.upcomingBills)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Monthly goal & SIP targets</span>
              <span className="num font-medium text-slate-900">
                {formatINR(safeToSpend.goalAllocations)}
              </span>
            </div>
          </div>
        </section>

        {/* Right: Output & Affordability Check (7) */}
        <div className="lg:col-span-7 space-y-5">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[13px] text-slate-500">
                  Available to spend freely ·{' '}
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
                  </span>
                </p>
                <p
                  className={`num mt-2 text-[42px] font-semibold tracking-tight leading-none ${
                    safeToSpend.totalSafe >= 0 ? 'text-slate-900' : 'text-red-600'
                  }`}
                >
                  {formatINR(safeToSpend.totalSafe)}
                </p>
              </div>
              <div className="flex items-center gap-6">
                <div>
                  <p className="text-[12px] text-slate-500">Daily pace</p>
                  <p className="num mt-0.5 text-[20px] font-semibold text-emerald-700">
                    {formatINR(Math.max(0, safeToSpend.dailySafe))}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-slate-500">Weekly pace</p>
                  <p className="num mt-0.5 text-[20px] font-semibold text-slate-900">
                    {formatINR(Math.max(0, safeToSpend.weeklySafe))}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 20, left: 10, bottom: 0 }}>
                  <XAxis
                    type="number"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748B', fontSize: 12 }}
                    tickFormatter={(v) => formatINRCompact(Number(v))}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={110}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#334155', fontSize: 13 }}
                  />
                  <Tooltip
                    cursor={{ fill: '#F8FAFC' }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '10px',
                      fontSize: '13px',
                    }}
                    formatter={(value) => [formatINR(Number(value ?? 0)), 'Amount']}
                  />
                  <Bar dataKey="value" radius={[0, 5, 5, 0]} barSize={22}>
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Can I afford this? */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-[16px] font-semibold text-slate-900">
              Can I afford this purchase?
            </h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Test an unplanned buy before checking out to see how it affects your daily allowance.
            </p>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
              <input
                type="text"
                value={purchaseName}
                onChange={(e) => setPurchaseName(e.target.value)}
                placeholder="Item (e.g. Noise-cancelling headphones)"
                aria-label="Purchase item name"
                className="sm:col-span-7 rounded-lg border border-slate-200 px-3.5 py-2 text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
              />
              <input
                type="number"
                min="0"
                value={purchaseAmount}
                onChange={(e) => setPurchaseAmount(e.target.value)}
                placeholder="Amount in ₹"
                aria-label="Purchase amount in INR"
                className="num sm:col-span-5 rounded-lg border border-slate-200 px-3.5 py-2 text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            {checkAmt > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="text-[14px] font-medium text-slate-900">
                  {afterPurchase >= 15000 ? (
                    <span className="text-emerald-700">Yes — comfortably within range.</span>
                  ) : afterPurchase >= 0 ? (
                    <span className="text-amber-700">Fits, but leaves a tighter cushion.</span>
                  ) : (
                    <span className="text-red-600">
                      Over Safe-to-Spend by {formatINR(Math.abs(afterPurchase))}.
                    </span>
                  )}{' '}
                  <span className="font-normal text-slate-600">
                    {purchaseName.trim() ? purchaseName.trim() : 'This purchase'} ({formatINR(checkAmt)}) equals{' '}
                    <span className="num font-medium text-slate-800">{daysConsumed}</span> days of your daily allowance.
                  </span>
                </p>

                <div className="mt-4 grid grid-cols-3 gap-4 text-[13px]">
                  <div>
                    <p className="text-[12px] text-slate-500">Remaining safe balance</p>
                    <p
                      className={`num mt-0.5 text-[16px] font-semibold ${
                        afterPurchase >= 0 ? 'text-slate-900' : 'text-red-600'
                      }`}
                    >
                      {formatINR(afterPurchase)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] text-slate-500">New daily allowance</p>
                    <p className="num mt-0.5 text-[16px] font-semibold text-slate-900">
                      {formatINR(Math.max(0, newDaily))}/day
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] text-slate-500">Safety buffer</p>
                    <p className="num mt-0.5 text-[16px] font-semibold text-emerald-700">
                      {formatINR(safeToSpend.safetyBuffer)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
