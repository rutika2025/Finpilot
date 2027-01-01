export type NavPage =
  | 'overview'
  | 'transactions'
  | 'assistant'
  | 'budgets'
  | 'goals'
  | 'bills'
  | 'simulator'
  | 'weather'
  | 'safe-to-spend'
  | 'leaks'
  | 'settings';

export type TransactionType = 'expense' | 'income';

export type ExpenseCategory =
  | 'Housing & Rent'
  | 'Food & Dining'
  | 'Groceries'
  | 'Transport'
  | 'Utilities & Bills'
  | 'Subscriptions'
  | 'Shopping'
  | 'Health & Fitness'
  | 'Entertainment'
  | 'Travel'
  | 'Investments & SIP'
  | 'Education'
  | 'Personal Care'
  | 'Other';

export type IncomeCategory =
  | 'Salary'
  | 'Freelance'
  | 'Dividends & Interest'
  | 'Refund & Cashback'
  | 'Other Income';

export type Category = ExpenseCategory | IncomeCategory;

export type PaymentMethod =
  | 'UPI'
  | 'Credit Card'
  | 'Debit Card'
  | 'Net Banking'
  | 'Auto-Debit';

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  merchant: string;
  amount: number; // positive INR
  type: TransactionType;
  category: Category;
  paymentMethod: PaymentMethod;
  note?: string;
  autoCategorized?: boolean;
}

export type RecurringStatus = 'active' | 'paused' | 'cancel';
export type RecurringGroup = 'subscription' | 'utility' | 'investment';

export interface RecurringItem {
  id: string;
  merchant: string;
  category: ExpenseCategory;
  group: RecurringGroup;
  amount: number;
  previousAmount?: number;
  cadence: 'Monthly' | 'Quarterly' | 'Annual';
  dueDay: number;
  nextDueDate: string; // YYYY-MM-DD
  lastPaidDate: string;
  paymentMethod: PaymentMethod;
  occurrences: number;
  status: RecurringStatus;
  paidThisCycle: boolean;
  isManual?: boolean;
  priceCreepDelta: number; // latest - previous average
}

export interface SavingsGoal {
  id: string;
  name: string;
  category: string;
  targetAmount: number;
  currentAmount: number;
  monthlyContribution: number;
  targetDate: string; // YYYY-MM
}

export interface AccountProfile {
  name: string;
  role: string;
  city: string;
  liquidBalance: number;
  safetyBuffer: number;
  expectedRemainingIncome: number;
  cycleDaysRemaining: number;
}

export interface MonthlySummary {
  monthKey: string; // YYYY-MM
  label: string; // Dec 2026
  shortLabel: string; // Dec
  income: number;
  expenses: number; // excludes investments if noted, or total outflow
  investments: number;
  netSavings: number; // income - expenses (includes investments as wealth-building)
  cashSurplus: number; // income - expenses - investments
  savingsRate: number; // %
  transactionCount: number;
}

export interface CategoryBreakdown {
  category: ExpenseCategory;
  amount: number;
  share: number; // 0-100
  count: number;
  color: string;
  previousAmount: number;
  changePct: number | null;
}

export type LeakSeverity = 'high' | 'medium' | 'low';
export type LeakStatus = 'open' | 'addressed' | 'dismissed';

export interface MoneyLeak {
  id: string;
  title: string;
  kind: 'micro-spend' | 'subscription-overlap' | 'price-creep' | 'category-spike' | 'convenience';
  severity: LeakSeverity;
  monthlyAmount: number;
  annualAmount: number;
  fiveYearSipValue: number;
  summary: string;
  evidence: string;
  recommendation: string;
  merchants: string[];
  status: LeakStatus;
}

export type WeatherCondition =
  | 'Clear Skies'
  | 'Mostly Sunny'
  | 'Partly Cloudy'
  | 'Overcast'
  | 'Storm Warning';

export interface WeatherFactor {
  id: string;
  label: string;
  score: number; // 0-100
  weight: number; // 0-1
  currentValue: string;
  benchmark: string;
  status: 'Strong' | 'Fair' | 'Needs attention';
  tip: string;
}

export interface MoneyWeather {
  score: number; // 0-100
  condition: WeatherCondition;
  headline: string;
  summary: string;
  factors: WeatherFactor[];
  history: { month: string; score: number; savingsRate: number }[];
}

export interface SafeToSpendResult {
  liquidBalance: number;
  expectedIncome: number;
  upcomingBills: number;
  goalAllocations: number;
  safetyBuffer: number;
  totalSafe: number;
  dailySafe: number;
  weeklySafe: number;
  daysRemaining: number;
  status: 'Comfortable' | 'Balanced' | 'Tight';
}

export interface AssistantMetric {
  label: string;
  value: string;
  tone?: 'default' | 'positive' | 'warning' | 'negative';
}

export interface AssistantRow {
  label: string;
  detail?: string;
  value: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  metrics?: AssistantMetric[];
  rows?: AssistantRow[];
  rowsTitle?: string;
  followUps?: string[];
  navigateTo?: { label: string; page: NavPage };
}

export interface SmartBudget {
  category: ExpenseCategory;
  monthlyLimit: number; // INR
}

export interface BudgetProgress {
  category: ExpenseCategory;
  color: string;
  monthlyLimit: number;
  spent: number;
  remaining: number;
  utilizationPct: number;
  threeMonthAvg: number;
  suggestedLimit: number;
  transactionCount: number;
  status: 'On track' | 'Near limit' | 'Over budget';
}

export interface AppPreferences {
  warningThresholdPct: number; // default 80
  autoCategorizeEnabled: boolean;
  defaultMonth: string;
  showCompactAmounts: boolean;
}
