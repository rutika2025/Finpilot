import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RotateCcw } from 'lucide-react';
import { AccountProfile, MonthlySummary, SavingsGoal } from '../types/finance';
import { CURRENT_MONTH_KEY, runWhatIfSimulation, scoreToCondition } from '../utils/finance';
import { formatINR, formatINRCompact, formatPct } from '../utils/format';

interface SimulatorPageProps {
  profile: AccountProfile;
  summaries: MonthlySummary[];
  goals: SavingsGoal[];
}

const HORIZONS = [
  { label: '6 months', months: 6 },
  { label: '1 year', months: 12 },
  { label: '3 years', months: 36 },
  { label: '5 years', months: 60 },
];

export const SimulatorPage: React.FC<SimulatorPageProps> = ({
  profile,
  summaries,
  goals,
}) => {
  const completed = summaries.filter((s) => s.monthKey !== CURRENT_MONTH_KEY && s.income > 0);
  const recent = completed.slice(-3);
  const baselineIncome =
    recent.length > 0 ? Math.round(recent.reduce((s, m) => s + m.income, 0) / recent.length) : 145000;
  const baselineExpenses =
    recent.length > 0 ? Math.round(recent.reduce((s, m) => s + m.expenses, 0) / recent.length) : 95000;
  const baselineMonthlySavings = baselineIncome - baselineExpenses;
  const startingWealth =
    profile.liquidBalance + goals.reduce((s, g) => s + g.currentAmount, 0);

  const [diningDelta, setDiningDelta] = useState(0);
  const [shoppingDelta, setShoppingDelta] = useState(0);
  const [subsDelta, setSubsDelta] = useState(0);
  const [incomeDelta, setIncomeDelta] = useState(0);
  const [newEmi, setNewEmi] = useState(0);
  const [oneTime, setOneTime] = useState(0);
  const [horizonMonths, setHorizonMonths] = useState(36);
  const [returnPct, setReturnPct] = useState(10);

  const totalExpenseDelta = diningDelta + shoppingDelta + subsDelta;

  const sim = useMemo(
    () =>
      runWhatIfSimulation({
        startingWealth,
        baselineMonthlySavings,
        monthlyIncomeDelta: incomeDelta,
        monthlyExpenseDelta: totalExpenseDelta,
        newMonthlyEmi: newEmi,
        oneTimePurchase: oneTime,
        horizonMonths,
        annualReturnPct: returnPct,
      }),
    [
      startingWealth,
      baselineMonthlySavings,
      incomeDelta,
      totalExpenseDelta,
      newEmi,
      oneTime,
      horizonMonths,
      returnPct,
    ]
  );

  const newIncome = Math.max(1, baselineIncome + incomeDelta);
  const newSavingsRate = (sim.newMonthlySavings / newIncome) * 100;
  const projectedScore = Math.max(25, Math.min(98, Math.round(55 + newSavingsRate * 0.95)));
  const projectedWeather = scoreToCondition(projectedScore).condition;

  const resetAll = () => {
    setDiningDelta(0);
    setShoppingDelta(0);
    setSubsDelta(0);
    setIncomeDelta(0);
    setNewEmi(0);
    setOneTime(0);
  };

  const applyPreset = (preset: 'trim-food' | 'pause-subs' | 'hike' | 'laptop' | 'aggressive') => {
    resetAll();
    if (preset === 'trim-food') {
      setDiningDelta(-3500);
    } else if (preset === 'pause-subs') {
      setSubsDelta(-1500);
      setDiningDelta(-2000);
    } else if (preset === 'hike') {
      setIncomeDelta(Math.round(baselineIncome * 0.15));
    } else if (preset === 'laptop') {
      setOneTime(40000);
      setNewEmi(9500);
    } else if (preset === 'aggressive') {
      setDiningDelta(-4000);
      setShoppingDelta(-4500);
      setSubsDelta(-1500);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[26px] font-bold tracking-tight text-slate-900">
            What-If Simulator
          </h1>
          <p className="mt-1 text-[14px] text-slate-500">
            Test spending cuts, income raises, or major purchases against your 3-month baseline ({formatINR(baselineMonthlySavings)}/mo saved).
          </p>
        </div>

        <button
          type="button"
          onClick={resetAll}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset scenario</span>
        </button>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[12px] text-slate-500 mr-1">Presets:</span>
        {(
          [
            ['trim-food', 'Cut dining ₹3,500/mo'],
            ['pause-subs', 'Trim leaks & subs'],
            ['hike', 'Salary hike +15%'],
            ['laptop', 'Buy ₹1.2L gear on EMI'],
            ['aggressive', 'Save extra ₹10,000/mo'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => applyPreset(id)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-700 hover:border-emerald-600 hover:text-emerald-700 hover:bg-emerald-50/60 transition-colors whitespace-nowrap"
          >
            {label}
          </button>
        ))}
      </div>

      {/* Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Controls (5) */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <h2 className="font-display text-[16px] font-semibold text-slate-900">
            Adjust variables
          </h2>

          <div className="space-y-4">
            <SliderField
              id="sim-dining"
              label="Food & Dining change / mo"
              value={diningDelta}
              min={-8000}
              max={8000}
              step={500}
              onChange={setDiningDelta}
              invertTone
            />
            <SliderField
              id="sim-shopping"
              label="Shopping & Lifestyle change / mo"
              value={shoppingDelta}
              min={-15000}
              max={15000}
              step={500}
              onChange={setShoppingDelta}
              invertTone
            />
            <SliderField
              id="sim-subs"
              label="Subscriptions & Bills change / mo"
              value={subsDelta}
              min={-4000}
              max={4000}
              step={250}
              onChange={setSubsDelta}
              invertTone
            />
            <SliderField
              id="sim-income"
              label="Monthly income change"
              value={incomeDelta}
              min={-30000}
              max={60000}
              step={1000}
              onChange={setIncomeDelta}
            />
            <SliderField
              id="sim-emi"
              label="New monthly EMI"
              value={newEmi}
              min={0}
              max={30000}
              step={500}
              onChange={setNewEmi}
              invertTone
            />
            <SliderField
              id="sim-onetime"
              label="One-time purchase today"
              value={oneTime}
              min={0}
              max={300000}
              step={5000}
              onChange={setOneTime}
              invertTone
            />
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-4">
            <div>
              <span className="block text-[13px] font-medium text-slate-700 mb-2">
                Projection horizon
              </span>
              <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1">
                {HORIZONS.map((h) => (
                  <button
                    key={h.months}
                    type="button"
                    onClick={() => setHorizonMonths(h.months)}
                    className={`rounded-md py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap ${
                      horizonMonths === h.months
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="sim-return" className="text-[13px] font-medium text-slate-700">
                  Expected annual return (compounded)
                </label>
                <span className="num text-[13px] font-semibold text-slate-900">{returnPct}%</span>
              </div>
              <input
                id="sim-return"
                type="range"
                min="0"
                max="14"
                step="1"
                value={returnPct}
                onChange={(e) => setReturnPct(Number(e.target.value))}
                className="fp-slider"
              />
            </div>
          </div>
        </section>

        {/* Results & Chart (7) */}
        <div className="lg:col-span-7 space-y-5">
          {/* KPI Row */}
          <section className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200">
            <div className="bg-white p-5">
              <p className="text-[12px] text-slate-500">Monthly cash flow delta</p>
              <p
                className={`num mt-1 text-[22px] font-semibold ${
                  sim.monthlyDelta >= 0 ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {formatINR(sim.monthlyDelta, true)}
              </p>
              <p className="mt-1 text-[12px] text-slate-500">
                New rate: <span className="num font-medium text-slate-800">{formatPct(newSavingsRate)}</span>
              </p>
            </div>
            <div className="bg-white p-5">
              <p className="text-[12px] text-slate-500">
                Net difference ({HORIZONS.find((h) => h.months === horizonMonths)?.label})
              </p>
              <p
                className={`num mt-1 text-[22px] font-semibold ${
                  sim.endDifference >= 0 ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {formatINR(sim.endDifference, true)}
              </p>
              <p className="mt-1 text-[12px] text-slate-500">
                vs baseline trajectory
              </p>
            </div>
            <div className="bg-white p-5">
              <p className="text-[12px] text-slate-500">Projected total corpus</p>
              <p className="num mt-1 text-[22px] font-semibold text-slate-900">
                {formatINRCompact(sim.endSimulated)}
              </p>
              <p className="mt-1 text-[12px] text-slate-500">
                Weather: <span className="font-medium text-slate-700">{projectedWeather}</span>
              </p>
            </div>
          </section>

          {/* Projection Chart */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display text-[16px] font-semibold text-slate-900">
                  Baseline vs. Simulated Wealth
                </h2>
                <p className="text-[13px] text-slate-500">
                  Starting from {formatINR(startingWealth)} combined liquid and goal savings
                </p>
              </div>
              <div className="flex items-center gap-4 text-[12px] text-slate-500">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-0.5 w-3 bg-[#047857]" />
                  Simulated
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-0.5 w-3 bg-[#94A3B8]" />
                  Baseline
                </span>
              </div>
            </div>

            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sim.points} margin={{ top: 8, right: 10, left: -4, bottom: 0 }}>
                  <defs>
                    <linearGradient id="simFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#047857" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#047857" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF2F6" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748B', fontSize: 12 }}
                    tickFormatter={(v) => formatINRCompact(Number(v))}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '10px',
                      fontSize: '13px',
                    }}
                    formatter={(value, name) => [
                      formatINR(Number(value ?? 0)),
                      name === 'simulated' ? 'Simulated' : 'Baseline',
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="baseline"
                    stroke="#94A3B8"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    fill="none"
                  />
                  <Area
                    type="monotone"
                    dataKey="simulated"
                    stroke="#047857"
                    strokeWidth={2.4}
                    fill="url(#simFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Goal Timeline Impact */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-[16px] font-semibold text-slate-900">
              Impact on your savings goals
            </h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              If your monthly delta ({formatINR(sim.monthlyDelta, true)}/mo) is directed toward one goal:
            </p>
            <div className="mt-4 divide-y divide-slate-100 text-[13px]">
              {goals.slice(0, 4).map((g) => {
                const rem = Math.max(0, g.targetAmount - g.currentAmount);
                const baseMo = g.monthlyContribution > 0 ? Math.ceil(rem / g.monthlyContribution) : 0;
                const newMonthly = Math.max(0, g.monthlyContribution + sim.monthlyDelta);
                const newMo = newMonthly > 0 ? Math.ceil(rem / newMonthly) : null;
                const diffMo = newMo !== null ? baseMo - newMo : null;

                return (
                  <div key={g.id} className="flex items-center justify-between gap-4 py-3 first:pt-1 last:pb-0">
                    <div>
                      <p className="font-medium text-slate-900">{g.name}</p>
                      <p className="text-[12px] text-slate-500">
                        Baseline: <span className="num">{baseMo}</span> mo · Remaining {formatINR(rem)}
                      </p>
                    </div>
                    <div className="text-right whitespace-nowrap">
                      {sim.monthlyDelta === 0 ? (
                        <span className="text-slate-400">No change</span>
                      ) : newMo === null ? (
                        <span className="text-red-600 font-medium">Paused</span>
                      ) : diffMo && diffMo > 0 ? (
                        <span className="text-emerald-700 font-medium">
                          {newMo} mo ({diffMo} mo faster)
                        </span>
                      ) : diffMo && diffMo < 0 ? (
                        <span className="text-amber-700 font-medium">
                          {newMo} mo ({Math.abs(diffMo)} mo slower)
                        </span>
                      ) : (
                        <span className="text-slate-600">{newMo} mo</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

interface SliderFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  invertTone?: boolean;
}

const SliderField: React.FC<SliderFieldProps> = ({
  id,
  label,
  value,
  min,
  max,
  step,
  onChange,
  invertTone = false,
}) => {
  const isGood = invertTone ? value < 0 : value > 0;
  const isBad = invertTone ? value > 0 : value < 0;
  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label htmlFor={id} className="text-[13px] font-medium text-slate-700">
          {label}
        </label>
        <span
          className={`num text-[13px] font-semibold ${
            value === 0 ? 'text-slate-500' : isGood ? 'text-emerald-700' : isBad ? 'text-amber-700' : 'text-slate-900'
          }`}
        >
          {formatINR(value, true)}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="fp-slider"
      />
    </div>
  );
};
