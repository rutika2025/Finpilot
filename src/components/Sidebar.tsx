import React, { useState } from 'react';
import {
  ArrowLeftRight,
  CloudSun,
  LayoutDashboard,
  MessageSquareText,
  PieChart,
  Radar,
  RotateCcw,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  TrendingDown,
  X,
} from 'lucide-react';
import { AccountProfile, NavPage } from '../types/finance';
import { USER_AVATAR_URL } from '../data/sampleData';
import { BrandMark } from './BrandMark';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  profile: AccountProfile;
  openLeaksCount: number;
  upcomingBillsCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onResetData: () => void;
}

interface NavItem {
  id: NavPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  meta?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onNavigate,
  profile,
  openLeaksCount,
  upcomingBillsCount,
  mobileOpen,
  onCloseMobile,
  onResetData,
}) => {
  const [imgError, setImgError] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const groups: { title: string; items: NavItem[] }[] = [
    {
      title: 'Workspace',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
        { id: 'assistant', label: 'AI Assistant', icon: MessageSquareText },
        { id: 'budgets', label: 'Smart Budgets', icon: PieChart },
        { id: 'goals', label: 'Savings Goals', icon: Target },
      ],
    },
    {
      title: 'Intelligence',
      items: [
        {
          id: 'bills',
          label: 'Bill Radar',
          icon: Radar,
          meta: upcomingBillsCount > 0 ? String(upcomingBillsCount) : undefined,
        },
        { id: 'simulator', label: 'What-If Simulator', icon: SlidersHorizontal },
        { id: 'weather', label: 'Money Weather', icon: CloudSun },
        { id: 'safe-to-spend', label: 'Safe-to-Spend', icon: ShieldCheck },
        {
          id: 'leaks',
          label: 'Money Leaks',
          icon: TrendingDown,
          meta: openLeaksCount > 0 ? String(openLeaksCount) : undefined,
        },
      ],
    },
    {
      title: 'System',
      items: [{ id: 'settings', label: 'Settings', icon: Settings }],
    },
  ];

  const handleSelect = (page: NavPage) => {
    onNavigate(page);
    onCloseMobile();
  };

  const initials = profile.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const content = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      {/* Brand Header */}
      <div className="flex h-[60px] items-center justify-between px-5 border-b border-slate-100 shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
        >
          <BrandMark className="w-7 h-7 shrink-0" />
          <span className="font-display text-[17px] font-bold tracking-tight text-slate-900">
            FinPilot
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Main navigation">
        {groups.map((group) => (
          <div key={group.title}>
            <div className="px-3 mb-2 text-[12px] font-medium text-slate-400">
              {group.title}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`group flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-[14px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-emerald-50/90 text-emerald-800'
                          : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-[17px] h-[17px] shrink-0 ${
                            active ? 'text-emerald-700' : 'text-slate-400 group-hover:text-slate-600'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.meta && (
                        <span
                          className={`num text-[12px] font-medium shrink-0 ${
                            active ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {item.meta}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Account Footer */}
      <div className="border-t border-slate-100 p-4 shrink-0">
        {confirmReset ? (
          <div className="space-y-2.5">
            <p className="text-[12px] text-slate-600 leading-snug">
              Restore the original sample ledger, goals, and settings?
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetData();
                  setConfirmReset(false);
                }}
                className="flex-1 rounded-lg bg-slate-900 px-3 py-1.5 text-[12px] font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Restore data
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-medium text-slate-600 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {!imgError ? (
                <img
                  src={USER_AVATAR_URL}
                  alt={profile.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-9 w-9 rounded-full object-cover object-top shrink-0 border border-slate-200"
                />
              ) : (
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-[12px] font-semibold text-emerald-800 shrink-0 border border-emerald-200">
                  {initials}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-slate-900 leading-tight">
                  {profile.name}
                </p>
                <p className="truncate text-[12px] text-slate-500 leading-tight mt-0.5">
                  {profile.city} · INR
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              title="Reset sample data"
              aria-label="Reset sample data"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop rail */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[252px]">
        {content}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="fixed inset-y-0 left-0 w-[272px] max-w-[85vw] shadow-xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
};
