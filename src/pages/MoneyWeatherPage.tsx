import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight } from 'lucide-react';
import { MoneyWeather, NavPage } from '../types/finance';
import { WeatherGlyph } from '../components/WeatherGlyph';

interface MoneyWeatherPageProps {
  weather: MoneyWeather;
  onNavigate: (page: NavPage) => void;
}

const SCALE_BANDS = [
  { label: 'Clear Skies', range: '85–100' },
  { label: 'Mostly Sunny', range: '70–84' },
  { label: 'Partly Cloudy', range: '55–69' },
  { label: 'Overcast', range: '40–54' },
  { label: 'Storm Warning', range: '0–39' },
];

export const MoneyWeatherPage: React.FC<MoneyWeatherPageProps> = ({
  weather,
  onNavigate,
}) => {
  const weakest = [...weather.factors].sort((a, b) => a.score - b.score).slice(0, 3);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[26px] font-bold tracking-tight text-slate-900">
          Money Weather
        </h1>
        <p className="mt-1 text-[14px] text-slate-500">
          A transparent financial health forecast calculated live from five weighted indicators in your workspace.
        </p>
      </div>

      {/* Hero Forecast Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-7">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <WeatherGlyph condition={weather.condition} size={84} className="shrink-0" />
            <div className="min-w-0">
              <p className="text-[13px] text-slate-500">Current financial forecast</p>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h2 className="font-display text-[32px] font-bold tracking-tight text-slate-900 leading-tight">
                  {weather.condition}
                </h2>
                <span className="num text-[20px] font-semibold text-emerald-700">
                  {weather.score} <span className="text-[14px] font-normal text-slate-400">/ 100</span>
                </span>
              </div>
              <p className="mt-2 text-[14px] text-slate-600 leading-relaxed max-w-xl">
                {weather.summary}
              </p>
            </div>
          </div>

          {/* 5-band scale */}
          <div className="mt-7 border-t border-slate-100 pt-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[12px]">
              {SCALE_BANDS.map((b) => {
                const active = b.label === weather.condition;
                return (
                  <div
                    key={b.label}
                    className={`rounded-lg px-2.5 py-2 ${
                      active ? 'bg-slate-900 text-white' : 'text-slate-500'
                    }`}
                  >
                    <p className={`font-medium ${active ? 'text-white' : 'text-slate-700'}`}>
                      {b.label}
                    </p>
                    <p className={`num mt-0.5 text-[11px] ${active ? 'text-slate-300' : 'text-slate-400'}`}>
                      {b.range}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* History Trend */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-[16px] font-semibold text-slate-900">
              Recent Health Trend
            </h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Index movement across completed billing cycles
            </p>
          </div>
          <div className="mt-4 h-[195px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weather.history} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="weatherFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#047857" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#047857" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF2F6" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                <YAxis
                  domain={[0, 100]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    borderRadius: '10px',
                    fontSize: '13px',
                  }}
                  formatter={(value) => [`${value} / 100`, 'Health Index']}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="#047857"
                  strokeWidth={2.2}
                  fill="url(#weatherFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* 5-Factor Breakdown */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-4">
          <h2 className="font-display text-[16px] font-semibold text-slate-900">
            Score breakdown
          </h2>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Every point is computed deterministically from your live ledger, goals, and detected leaks.
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          {weather.factors.map((f) => (
            <div key={f.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 py-4 first:pt-2 last:pb-0 items-center">
              <div className="md:col-span-4">
                <p className="text-[14px] font-medium text-slate-900">
                  {f.label}{' '}
                  <span className="num text-[12px] font-normal text-slate-400">
                    ({Math.round(f.weight * 100)}% weight)
                  </span>
                </p>
                <p className="text-[12px] text-slate-500 mt-0.5">{f.tip}</p>
              </div>

              <div className="md:col-span-3 flex items-center gap-2 text-[13px]">
                <span className="num font-semibold text-slate-900">{f.currentValue}</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="text-slate-500 text-[12px]">{f.benchmark}</span>
              </div>

              <div className="md:col-span-3">
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    style={{ width: `${f.score}%` }}
                    className={`h-full transition-all duration-300 ${
                      f.score >= 75
                        ? 'bg-[#047857]'
                        : f.score >= 55
                        ? 'bg-amber-500'
                        : 'bg-red-600'
                    }`}
                  />
                </div>
              </div>

              <div className="md:col-span-2 flex items-center md:justify-end gap-2 text-[13px]">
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
                <span className="num font-semibold text-slate-900">{f.score}/100</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Fastest Ways to Improve */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-display text-[16px] font-semibold text-slate-900">
          Fastest ways to improve your forecast
        </h2>
        <div className="mt-4 divide-y divide-slate-100">
          {weakest.map((f, idx) => {
            const gain = Math.max(1, Math.round((100 - f.score) * f.weight * 0.6));
            const linkMap: Record<string, { label: string; page: NavPage }> = {
              'leak-control': { label: 'Inspect Money Leaks', page: 'leaks' },
              runway: { label: 'Boost Emergency Fund', page: 'goals' },
              'savings-rate': { label: 'Model in What-If', page: 'simulator' },
              'fixed-ratio': { label: 'Review Bills', page: 'bills' },
              stability: { label: 'View Monthly Summary', page: 'transactions' },
            };
            const dest = linkMap[f.id] ?? { label: 'Open Overview', page: 'overview' };
            return (
              <div key={f.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-0">
                <div>
                  <p className="text-[14px] font-medium text-slate-900">
                    {String(idx + 1).padStart(2, '0')}. Strengthen {f.label}
                    <span className="num ml-2 text-[12px] font-medium text-emerald-700">
                      Up to +{gain} pts
                    </span>
                  </p>
                  <p className="text-[13px] text-slate-500 mt-0.5">{f.tip}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(dest.page)}
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0"
                >
                  <span>{dest.label}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
