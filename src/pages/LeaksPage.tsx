import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Check, RotateCcw } from 'lucide-react';
import { LeakStatus, MoneyLeak } from '../types/finance';
import { formatINR, formatINRCompact } from '../utils/format';

interface LeaksPageProps {
  leaks: MoneyLeak[];
  onUpdateLeakStatus: (id: string, status: LeakStatus) => void;
}

type LeakFilter = 'all' | 'open' | 'addressed' | 'dismissed';

export const LeaksPage: React.FC<LeaksPageProps> = ({ leaks, onUpdateLeakStatus }) => {
  const [filter, setFilter] = useState<LeakFilter>('all');

  const open = leaks.filter((l) => l.status === 'open');
  const addressed = leaks.filter((l) => l.status === 'addressed');

  const openMonthly = open.reduce((s, l) => s + l.monthlyAmount, 0);
  const openAnnual = openMonthly * 12;
  const openFiveYr = open.reduce((s, l) => s + l.fiveYearSipValue, 0);
  const reclaimedMonthly = addressed.reduce((s, l) => s + l.monthlyAmount, 0);

  const visible = leaks.filter((l) => (filter === 'all' ? true : l.status === filter));

  const chartData = leaks.map((l) => ({
    name:
      l.kind === 'micro-spend'
        ? 'Food & Café'
        : l.kind === 'convenience'
        ? 'Quick Commerce'
        : l.kind === 'subscription-overlap'
        ? 'Streaming Overlap'
        : l.kind === 'price-creep'
        ? 'Price Hikes'
        : 'Category Surge',
    monthly: l.monthlyAmount,
    annual: l.annualAmount,
    status: l.status,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[26px] font-bold tracking-tight text-slate-900">
          Hidden Money Leak Detector
        </h1>
        <p className="mt-1 text-[14px] text-slate-500">
          Automatic audit of micro-spends, overlapping subscriptions, silent price increases, and category surges in your live ledger.
        </p>
      </div>

      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200">
        <div className="bg-white p-5">
          <p className="text-[13px] text-slate-500">Open Monthly Leaks</p>
          <p
            className={`num mt-1.5 text-[24px] font-semibold ${
              openMonthly > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {formatINR(openMonthly)}
            <span className="text-[13px] font-normal text-slate-400">/mo</span>
          </p>
          <p className="mt-1 text-[12px] text-slate-500">
            {open.length} open finding{open.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="bg-white p-5">
          <p className="text-[13px] text-slate-500">Annualized Impact</p>
          <p className="num mt-1.5 text-[24px] font-semibold text-slate-900">
            {formatINR(openAnnual)}
          </p>
          <p className="mt-1 text-[12px] text-slate-500">Recoverable over 12 months</p>
        </div>

        <div className="bg-white p-5">
          <p className="text-[13px] text-slate-500">5-Year Opportunity Cost</p>
          <p className="num mt-1.5 text-[24px] font-semibold text-slate-900">
            {formatINRCompact(openFiveYr)}
          </p>
          <p className="mt-1 text-[12px] text-slate-500">If invested in SIP at 10% p.a.</p>
        </div>

        <div className="bg-white p-5">
          <p className="text-[13px] text-slate-500">Reclaimed So Far</p>
          <p className="num mt-1.5 text-[24px] font-semibold text-emerald-700">
            {formatINR(reclaimedMonthly)}
            <span className="text-[13px] font-normal text-slate-400">/mo</span>
          </p>
          <p className="mt-1 text-[12px] text-slate-500">
            {addressed.length} addressed · {formatINR(reclaimedMonthly * 12)}/yr
          </p>
        </div>
      </section>

      {/* Visual Breakdown */}
      {chartData.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-[16px] font-semibold text-slate-900">
            Monthly Leak Comparison
          </h2>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Estimated monthly recoverable rupee amount per detected pattern
          </p>
          <div className="mt-4 h-[210px] w-full">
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
                  width={126}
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
                  formatter={(value) => [formatINR(Number(value ?? 0)), 'Est. monthly leak']}
                />
                <Bar dataKey="monthly" fill="#D97706" radius={[0, 5, 5, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Filter Tabs */}
      <div className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-200/70 p-1">
        {(
          [
            ['all', `All (${leaks.length})`],
            ['open', `Open (${open.length})`],
            ['addressed', `Addressed (${addressed.length})`],
            ['dismissed', `Dismissed (${leaks.filter((l) => l.status === 'dismissed').length})`],
          ] as [LeakFilter, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
              filter === id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Leak Findings List */}
      <div className="space-y-4">
        {visible.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center text-[13px] text-slate-500">
            No findings in this category.
          </div>
        ) : (
          visible.map((leak) => {
            const sevLabel =
              leak.severity === 'high'
                ? 'High impact'
                : leak.severity === 'medium'
                ? 'Medium impact'
                : 'Low impact';
            const sevClass =
              leak.severity === 'high'
                ? 'text-red-600'
                : leak.severity === 'medium'
                ? 'text-amber-700'
                : 'text-slate-600';

            return (
              <article
                key={leak.id}
                className={`rounded-xl border border-slate-200 bg-white p-6 transition-opacity ${
                  leak.status !== 'open' ? 'opacity-75' : ''
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0 max-w-2xl">
                    <p className="text-[12px] text-slate-500">
                      <span className={`font-medium ${sevClass}`}>{sevLabel}</span>
                      {' · '}
                      <span className="capitalize">{leak.status}</span>
                    </p>
                    <h2 className="font-display text-[17px] font-semibold text-slate-900">
                      {leak.title}
                    </h2>
                    <p className="text-[14px] text-slate-700">{leak.summary}</p>
                    <p className="text-[13px] text-slate-500">{leak.evidence}</p>
                    <p className="pt-1 text-[13px] text-emerald-800">
                      Suggested step: <span className="text-slate-700">{leak.recommendation}</span>
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-4 shrink-0 border-t lg:border-t-0 border-slate-100 pt-4 lg:pt-0">
                    <div className="lg:text-right">
                      <p className="num text-[22px] font-semibold text-slate-900">
                        {formatINR(leak.monthlyAmount)}
                        <span className="text-[13px] font-normal text-slate-400">/mo</span>
                      </p>
                      <p className="num text-[12px] text-slate-500 mt-0.5">
                        {formatINR(leak.annualAmount)}/yr · {formatINRCompact(leak.fiveYearSipValue)} in 5y
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {leak.status === 'open' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onUpdateLeakStatus(leak.id, 'addressed')}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#047857] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#065F46] transition-colors whitespace-nowrap"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Mark addressed</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateLeakStatus(leak.id, 'dismissed')}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-medium text-slate-600 hover:bg-slate-50 transition-colors whitespace-nowrap"
                          >
                            Dismiss
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onUpdateLeakStatus(leak.id, 'open')}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reopen</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
