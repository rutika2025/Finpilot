import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  Category,
  PaymentMethod,
  Transaction,
  TransactionType,
} from '../types/finance';
import {
  autoCategorize,
  EXPENSE_CATEGORIES,
  extractMerchantName,
  INCOME_CATEGORIES,
} from '../utils/categorizer';

interface AddTransactionModalProps {
  open: boolean;
  defaultDate: string;
  autoCategorizeEnabled?: boolean;
  onClose: () => void;
  onAdd: (tx: Omit<Transaction, 'id'>) => void;
}

const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Credit Card',
  'Debit Card',
  'Net Banking',
  'Auto-Debit',
];

const QUICK_EXAMPLES: {
  label: string;
  type: TransactionType;
  description: string;
  amount: string;
  method: PaymentMethod;
}[] = [
  { label: 'Swiggy ₹480', type: 'expense', description: 'Swiggy Dinner — Truffles', amount: '480', method: 'UPI' },
  { label: 'Uber ₹260', type: 'expense', description: 'Uber Go — Office Commute', amount: '260', method: 'UPI' },
  { label: 'Blinkit ₹740', type: 'expense', description: 'Blinkit Groceries & Milk', amount: '740', method: 'UPI' },
  { label: 'Freelance ₹15,000', type: 'income', description: 'Freelance Design Consultation', amount: '15000', method: 'Net Banking' },
];

export const AddTransactionModal: React.FC<AddTransactionModalProps> = ({
  open,
  defaultDate,
  autoCategorizeEnabled = true,
  onClose,
  onAdd,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(defaultDate);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [category, setCategory] = useState<Category>('Other');
  const [manualCategory, setManualCategory] = useState(false);
  const [matchedKeyword, setMatchedKeyword] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setDate(defaultDate);
      setError('');
    }
  }, [open, defaultDate]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!manualCategory && autoCategorizeEnabled) {
      const res = autoCategorize(description, type);
      setCategory(res.category);
      setMatchedKeyword(res.matchedKeyword);
    } else if (!autoCategorizeEnabled) {
      setMatchedKeyword(null);
    }
  }, [description, type, manualCategory, autoCategorizeEnabled]);

  if (!open) return null;

  const categories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  const handleTypeChange = (next: TransactionType) => {
    setType(next);
    setManualCategory(false);
    if (autoCategorizeEnabled) {
      const res = autoCategorize(description, next);
      setCategory(res.category);
      setMatchedKeyword(res.matchedKeyword);
    } else {
      setCategory(next === 'income' ? 'Other Income' : 'Other');
      setMatchedKeyword(null);
    }
  };

  const applyExample = (ex: (typeof QUICK_EXAMPLES)[number]) => {
    setType(ex.type);
    setDescription(ex.description);
    setAmount(ex.amount);
    setPaymentMethod(ex.method);
    setManualCategory(false);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!description.trim()) {
      setError('Enter a description or merchant name.');
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('Enter a valid amount greater than ₹0.');
      return;
    }

    onAdd({
      date,
      description: description.trim(),
      merchant: extractMerchantName(description),
      amount: Math.round(numeric),
      type,
      category,
      paymentMethod,
      note: note.trim() || undefined,
      autoCategorized: !manualCategory && Boolean(matchedKeyword),
    });

    // Reset form
    setDescription('');
    setAmount('');
    setNote('');
    setManualCategory(false);
    setMatchedKeyword(null);
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-tx-title"
    >
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 id="add-tx-title" className="font-display text-[17px] font-semibold text-slate-900">
            Add transaction
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Type segmented toggle */}
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`rounded-md py-2 text-[13px] font-medium transition-colors whitespace-nowrap ${
                type === 'expense'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`rounded-md py-2 text-[13px] font-medium transition-colors whitespace-nowrap ${
                type === 'income'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Income
            </button>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="tx-desc" className="block text-[13px] font-medium text-slate-700 mb-1.5">
              Merchant or description
            </label>
            <input
              id="tx-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                type === 'expense'
                  ? 'e.g. Swiggy dinner, Uber to airport, Airtel fiber'
                  : 'e.g. Monthly salary, Freelance invoice'
              }
              autoFocus
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          {/* Amount & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tx-amount" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Amount (₹)
              </label>
              <input
                id="tx-amount"
                type="number"
                min="1"
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="num w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="tx-date" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Date
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="num w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-[14px] text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Category & Payment Method */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tx-cat" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Category
              </label>
              <select
                id="tx-cat"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value as Category);
                  setManualCategory(true);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[14px] text-slate-900 focus:border-emerald-600 focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              {matchedKeyword && !manualCategory && (
                <p className="mt-1 text-[12px] text-emerald-700">
                  Auto-categorized from &ldquo;{matchedKeyword}&rdquo;
                </p>
              )}
              {manualCategory && (
                <button
                  type="button"
                  onClick={() => setManualCategory(false)}
                  className="mt-1 text-[12px] text-slate-500 hover:text-slate-800 underline underline-offset-2"
                >
                  Use automatic category
                </button>
              )}
            </div>

            <div>
              <label htmlFor="tx-method" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Payment method
              </label>
              <select
                id="tx-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[14px] text-slate-900 focus:border-emerald-600 focus:outline-none"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Note */}
          <div>
            <label htmlFor="tx-note" className="block text-[13px] font-medium text-slate-700 mb-1.5">
              Note (optional)
            </label>
            <input
              id="tx-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add context for your ledger"
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          {/* Quick-fill examples */}
          <div className="pt-1">
            <p className="text-[12px] text-slate-500 mb-1.5">Quick fill:</p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => applyExample(ex)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[12px] text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="text-[13px] font-medium text-red-600" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#047857] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#065F46] transition-colors whitespace-nowrap"
            >
              Save transaction
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
