import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { AccountProfile, AppPreferences, Transaction } from '../types/finance';
import { exportTransactionsCSV, formatINR, formatMonthLabel } from '../utils/format';

interface SettingsPageProps {
  profile: AccountProfile;
  preferences: AppPreferences;
  availableMonths: string[];
  transactions: Transaction[];
  onUpdateProfile: (patch: Partial<AccountProfile>) => void;
  onUpdatePreferences: (patch: Partial<AppPreferences>) => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => boolean;
  onResetData: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  profile,
  preferences,
  availableMonths,
  transactions,
  onUpdateProfile,
  onUpdatePreferences,
  onExportBackup,
  onImportBackup,
  onResetData,
}) => {
  const [name, setName] = useState(profile.name);
  const [city, setCity] = useState(profile.city);
  const [liquidBalance, setLiquidBalance] = useState(String(profile.liquidBalance));
  const [safetyBuffer, setSafetyBuffer] = useState(String(profile.safetyBuffer));
  const [cycleDays, setCycleDays] = useState(String(profile.cycleDaysRemaining));
  const [savedNotice, setSavedNotice] = useState(false);
  const [importError, setImportError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      name: name.trim() || profile.name,
      city: city.trim() || profile.city,
      liquidBalance: Math.max(0, Number(liquidBalance) || 0),
      safetyBuffer: Math.max(0, Number(safetyBuffer) || 0),
      cycleDaysRemaining: Math.max(1, Math.min(31, Number(cycleDays) || 30)),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportBackup(String(reader.result ?? ''));
      if (!ok) {
        setImportError('That file does not look like a valid FinPilot JSON backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[26px] font-bold tracking-tight text-slate-900">
          Settings
        </h1>
        <p className="mt-1 text-[14px] text-slate-500">
          Manage your profile, budget alert preferences, and local browser backups. Everything runs free on your device.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Profile & Financial Baseline (7) */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-[16px] font-semibold text-slate-900">
            Account profile & cycle baseline
          </h2>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Used across Safe-to-Spend, Money Weather, and the AI Assistant.
          </p>

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="set-name" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                  Display name
                </label>
                <input
                  id="set-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-[14px] text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="set-city" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                  City
                </label>
                <input
                  id="set-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-[14px] text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="set-balance" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                  Liquid balance (₹)
                </label>
                <input
                  id="set-balance"
                  type="number"
                  min="0"
                  step="500"
                  value={liquidBalance}
                  onChange={(e) => setLiquidBalance(e.target.value)}
                  className="num w-full rounded-lg border border-slate-200 px-3.5 py-2 text-[14px] text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="set-buffer" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                  Safety buffer (₹)
                </label>
                <input
                  id="set-buffer"
                  type="number"
                  min="0"
                  step="500"
                  value={safetyBuffer}
                  onChange={(e) => setSafetyBuffer(e.target.value)}
                  className="num w-full rounded-lg border border-slate-200 px-3.5 py-2 text-[14px] text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="set-days" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                  Cycle days left
                </label>
                <input
                  id="set-days"
                  type="number"
                  min="1"
                  max="31"
                  value={cycleDays}
                  onChange={(e) => setCycleDays(e.target.value)}
                  className="num w-full rounded-lg border border-slate-200 px-3.5 py-2 text-[14px] text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <p className="text-[12px] text-slate-500">
                Currency: <span className="font-medium text-slate-700">Indian Rupee (₹ · INR)</span>
              </p>
              <div className="flex items-center gap-3">
                {savedNotice && (
                  <span className="text-[13px] font-medium text-emerald-700">Saved</span>
                )}
                <button
                  type="submit"
                  className="rounded-lg bg-[#047857] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#065F46] transition-colors whitespace-nowrap"
                >
                  Save profile
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* Preferences (5) */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div>
            <h2 className="font-display text-[16px] font-semibold text-slate-900">
              Workspace preferences
            </h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Tune alerts and default reporting behavior.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="pref-threshold" className="text-[13px] font-medium text-slate-700">
                Budget warning threshold
              </label>
              <span className="num text-[13px] font-semibold text-slate-900">
                {preferences.warningThresholdPct}%
              </span>
            </div>
            <input
              id="pref-threshold"
              type="range"
              min="50"
              max="95"
              step="5"
              value={preferences.warningThresholdPct}
              onChange={(e) =>
                onUpdatePreferences({ warningThresholdPct: Number(e.target.value) })
              }
              className="fp-slider"
            />
            <p className="mt-1 text-[12px] text-slate-500">
              Categories turn amber once spending passes this percentage of their monthly limit.
            </p>
          </div>

          <div>
            <label htmlFor="pref-month" className="block text-[13px] font-medium text-slate-700 mb-1.5">
              Default summary month
            </label>
            <select
              id="pref-month"
              value={preferences.defaultMonth}
              onChange={(e) => onUpdatePreferences({ defaultMonth: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[14px] text-slate-900 focus:border-emerald-600 focus:outline-none"
            >
              {availableMonths.map((mk) => (
                <option key={mk} value={mk}>
                  {formatMonthLabel(mk, true)}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-start gap-3 cursor-pointer pt-2 border-t border-slate-100">
            <input
              type="checkbox"
              checked={preferences.autoCategorizeEnabled}
              onChange={(e) =>
                onUpdatePreferences({ autoCategorizeEnabled: e.target.checked })
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
            />
            <span>
              <span className="block text-[13px] font-medium text-slate-800">
                Automatic expense categorization
              </span>
              <span className="block text-[12px] text-slate-500">
                Match merchant keywords like Swiggy, Uber, Blinkit, and Airtel when adding transactions.
              </span>
            </span>
          </label>
        </section>
      </div>

      {/* Data Management & Privacy */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="max-w-xl">
            <h2 className="font-display text-[16px] font-semibold text-slate-900">
              Data, backups & privacy
            </h2>
            <p className="mt-1 text-[13px] text-slate-500 leading-relaxed">
              Your {transactions.length} transactions, budgets, goals, and preferences are stored locally in this browser. No bank credentials, cloud subscriptions, or paid APIs are used. Current liquid balance tracked: <span className="num font-medium text-slate-700">{formatINR(profile.liquidBalance)}</span>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => exportTransactionsCSV(transactions, 'finpilot-all-transactions.csv')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Backup JSON</span>
            </button>

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              <span>Import JSON</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileImport}
              className="hidden"
            />
          </div>
        </div>

        {importError && (
          <p className="mt-3 text-[13px] font-medium text-red-600" role="alert">
            {importError}
          </p>
        )}

        <div className="mt-5 pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-medium text-slate-800">Restore sample workspace</p>
            <p className="text-[12px] text-slate-500">
              Clears local edits and reloads FinPilot&apos;s original 6-month sample dataset.
            </p>
          </div>

          {confirmReset ? (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onResetData();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-red-600 px-3.5 py-2 text-[13px] font-medium text-white hover:bg-red-700 transition-colors whitespace-nowrap"
              >
                Confirm reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:border-red-300 hover:text-red-600 transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore sample data</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
