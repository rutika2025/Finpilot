import React from 'react';
import { Menu, Plus } from 'lucide-react';
import { NavPage } from '../types/finance';

const PAGE_LABELS: Record<NavPage, string> = {
  overview: 'Overview',
  transactions: 'Transactions',
  assistant: 'AI Assistant',
  budgets: 'Smart Budgets',
  goals: 'Savings Goals',
  bills: 'Bill Radar',
  simulator: 'What-If Simulator',
  weather: 'Money Weather',
  'safe-to-spend': 'Safe-to-Spend',
  leaks: 'Money Leaks',
  settings: 'Settings',
};

interface TopBarProps {
  activePage: NavPage;
  onOpenMobileMenu: () => void;
  onOpenAddTransaction: () => void;
  onNavigateHome: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activePage,
  onOpenMobileMenu,
  onOpenAddTransaction,
  onNavigateHome,
}) => {
  return (
    <header className="sticky top-0 z-20 flex h-[60px] items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[14px] min-w-0">
          <button
            type="button"
            onClick={onNavigateHome}
            className="text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            FinPilot
          </button>
          <span className="text-slate-300 select-none" aria-hidden="true">/</span>
          <span className="font-medium text-slate-900 truncate">
            {PAGE_LABELS[activePage]}
          </span>
        </nav>
      </div>

      <button
        type="button"
        onClick={onOpenAddTransaction}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#065F46] transition-colors whitespace-nowrap shrink-0"
      >
        <Plus className="w-4 h-4 shrink-0" />
        <span>Add transaction</span>
      </button>
    </header>
  );
};
