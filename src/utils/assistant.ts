import {
  AccountProfile,
  AssistantMessage,
  BudgetProgress,
  CategoryBreakdown,
  ExpenseCategory,
  MoneyLeak,
  MoneyWeather,
  MonthlySummary,
  RecurringItem,
  SafeToSpendResult,
  SavingsGoal,
  Transaction,
} from '../types/finance';
import {
  computeCategoryBreakdown,
  DEFAULT_ANALYSIS_MONTH,
  futureValueMonthlySip,
} from './finance';
import {
  formatDateShort,
  formatINR,
  formatINRCompact,
  formatMonthLabel,
  formatPct,
  getMonthKey,
} from './format';

export interface AssistantContext {
  transactions: Transaction[];
  summaries: MonthlySummary[];
  selectedMonth: string;
  profile: AccountProfile;
  recurring: RecurringItem[];
  goals: SavingsGoal[];
  leaks: MoneyLeak[];
  weather: MoneyWeather;
  safeToSpend: SafeToSpendResult;
  budgets: BudgetProgress[];
}

const MONTH_ALIASES: Record<string, string> = {
  january: '2027-01',
  jan: '2027-01',
  december: '2026-12',
  dec: '2026-12',
  november: '2026-11',
  nov: '2026-11',
  october: '2026-10',
  oct: '2026-10',
  september: '2026-09',
  sep: '2026-09',
  sept: '2026-09',
  august: '2026-08',
  aug: '2026-08',
};

const CATEGORY_ALIASES: { category: ExpenseCategory; terms: string[] }[] = [
  { category: 'Food & Dining', terms: ['food', 'dining', 'restaurant', 'coffee', 'eating out', 'lunch', 'dinner', 'delivery'] },
  { category: 'Groceries', terms: ['grocery', 'groceries', 'supermarket', 'quick commerce', 'vegetables', 'milk'] },
  { category: 'Housing & Rent', terms: ['rent', 'housing', 'flat', 'maintenance'] },
  { category: 'Transport', terms: ['transport', 'commute', 'cab', 'auto', 'petrol', 'fuel', 'metro', 'traveling'] },
  { category: 'Utilities & Bills', terms: ['utility', 'utilities', 'electricity', 'broadband', 'internet', 'wifi', 'mobile bill', 'phone bill'] },
  { category: 'Subscriptions', terms: ['subscription', 'subscriptions', 'ott', 'streaming'] },
  { category: 'Shopping', terms: ['shopping', 'clothes', 'electronics', 'fashion', 'online shopping'] },
  { category: 'Health & Fitness', terms: ['health', 'fitness', 'gym', 'pharmacy', 'medical', 'doctor', 'medicine'] },
  { category: 'Entertainment', terms: ['entertainment', 'movie', 'movies', 'concert', 'cinema', 'pub'] },
  { category: 'Travel', terms: ['travel', 'flight', 'flights', 'hotel', 'trip', 'vacation'] },
  { category: 'Investments & SIP', terms: ['investment', 'investments', 'sip', 'mutual fund', 'invested', 'investing'] },
  { category: 'Education', terms: ['education', 'books', 'course', 'learning'] },
  { category: 'Personal Care', terms: ['personal care', 'salon', 'haircut', 'grooming', 'skincare'] },
];

function parseAmountINR(q: string): number | null {
  const cleaned = q.replace(/₹|rs\.?|inr/gi, ' ');
  const lakhMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|lacs|l)\b/i);
  if (lakhMatch) return Math.round(parseFloat(lakhMatch[1]) * 100000);
  const kMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*k\b/i);
  if (kMatch) return Math.round(parseFloat(kMatch[1]) * 1000);
  const numMatch = cleaned.match(/\b(\d{1,3}(?:,\d{2,3})+|\d{3,8})\b/);
  if (numMatch) return Math.round(parseFloat(numMatch[1].replace(/,/g, '')));
  return null;
}

function detectMonthsInQuery(q: string): string[] {
  const found: string[] = [];
  const tokens = q.toLowerCase().split(/[^a-z]+/);
  for (const tok of tokens) {
    if (MONTH_ALIASES[tok] && !found.includes(MONTH_ALIASES[tok])) {
      found.push(MONTH_ALIASES[tok]);
    }
  }
  return found;
}

function makeReply(
  partial: Omit<AssistantMessage, 'id' | 'role' | 'timestamp'>
): AssistantMessage {
  const now = new Date();
  const timestamp = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  return {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    role: 'assistant',
    timestamp,
    ...partial,
  };
}

export function answerFinancialQuestion(
  question: string,
  ctx: AssistantContext
): AssistantMessage {
  const q = question.trim();
  const lower = q.toLowerCase();
  const monthsInQ = detectMonthsInQuery(lower);
  const targetMonth = monthsInQ[0] ?? ctx.selectedMonth ?? DEFAULT_ANALYSIS_MONTH;
  const targetLabel = formatMonthLabel(targetMonth, true);

  // 1. Affordability / "Can I afford ₹X?"
  if (/(can i afford|afford|should i buy|buy a|purchase of)/.test(lower)) {
    const amount = parseAmountINR(lower);
    const { totalSafe, dailySafe, daysRemaining } = ctx.safeToSpend;
    if (amount && amount > 0) {
      const remaining = totalSafe - amount;
      const newDaily = remaining / daysRemaining;
      const daysWorth = dailySafe > 0 ? Math.round(amount / dailySafe) : 0;
      const verdict =
        remaining >= 10000
          ? `Yes — a ${formatINR(amount)} purchase fits comfortably inside your current Safe-to-Spend balance.`
          : remaining >= 0
          ? `You can afford ${formatINR(amount)}, though it leaves a relatively tight cushion for the rest of the cycle.`
          : `Not comfortably right now — ${formatINR(amount)} exceeds your Safe-to-Spend balance by ${formatINR(Math.abs(remaining))}.`;
      return makeReply({
        text: `${verdict} This equals roughly ${daysWorth} days of your daily spending allowance (assuming bills, goals, and your ${formatINR(ctx.safeToSpend.safetyBuffer)} buffer stay untouched).`,
        metrics: [
          { label: 'Purchase Cost', value: formatINR(amount) },
          {
            label: 'Remaining Safe-to-Spend',
            value: formatINR(remaining),
            tone: remaining >= 10000 ? 'positive' : remaining >= 0 ? 'warning' : 'negative',
          },
          { label: 'New Daily Allowance', value: `${formatINR(Math.max(0, newDaily))}/day` },
        ],
        followUps: [
          'What is my Safe-to-Spend breakdown?',
          'How can I save ₹10,000 more every month?',
          'Show my biggest money leaks',
        ],
        navigateTo: { label: 'Open Safe-to-Spend calculator', page: 'safe-to-spend' },
      });
    }
  }

  // 2. Compare two months
  if (monthsInQ.length >= 2 || (/compare|vs|versus/.test(lower) && monthsInQ.length >= 1)) {
    const mA = monthsInQ[0];
    const mB = monthsInQ[1] ?? '2026-11';
    const sumA = ctx.summaries.find((s) => s.monthKey === mA);
    const sumB = ctx.summaries.find((s) => s.monthKey === mB);
    if (sumA && sumB) {
      const expDiff = sumA.expenses - sumB.expenses;
      const pct = sumB.expenses > 0 ? (expDiff / sumB.expenses) * 100 : 0;
      const dir = expDiff > 0 ? 'higher' : 'lower';
      return makeReply({
        text: `Living expenses in ${sumA.label} were ${formatINR(Math.abs(expDiff))} ${dir} (${formatPct(Math.abs(pct))}) than in ${sumB.label}. Your savings rate moved from ${formatPct(sumB.savingsRate)} to ${formatPct(sumA.savingsRate)}.`,
        metrics: [
          { label: `${sumA.label} Expenses`, value: formatINR(sumA.expenses) },
          { label: `${sumB.label} Expenses`, value: formatINR(sumB.expenses) },
          {
            label: 'Difference',
            value: formatINR(expDiff, true),
            tone: expDiff <= 0 ? 'positive' : 'warning',
          },
        ],
        rowsTitle: 'Side-by-side summary',
        rows: [
          { label: 'Income', detail: `${sumB.label}: ${formatINR(sumB.income)}`, value: `${sumA.label}: ${formatINR(sumA.income)}` },
          { label: 'SIPs & Investments', detail: `${sumB.label}: ${formatINR(sumB.investments)}`, value: `${sumA.label}: ${formatINR(sumA.investments)}` },
          { label: 'Net Savings', detail: `${sumB.label}: ${formatINR(sumB.netSavings)}`, value: `${sumA.label}: ${formatINR(sumA.netSavings)}` },
        ],
        followUps: [
          `Show my ${sumA.label} category breakdown`,
          'What caused my biggest spending leaks?',
        ],
      });
    }
  }

  // 3. What-if / saving ₹X per month
  if (/(what if|if i cut|if i save|if i reduce|if i invest|save .* more)/.test(lower)) {
    const amount = parseAmountINR(lower) ?? 5000;
    const oneYr = amount * 12;
    const threeYrSip = Math.round(futureValueMonthlySip(amount, 0.1, 36));
    const fiveYrSip = Math.round(futureValueMonthlySip(amount, 0.1, 60));
    const openLeaks = ctx.leaks.filter((l) => l.status === 'open');
    const leakTotal = openLeaks.reduce((s, l) => s + l.monthlyAmount, 0);

    return makeReply({
      text: `Freeing up ${formatINR(amount)} every month adds ${formatINR(oneYr)} in your first year. If invested in an equity index SIP averaging 10% annually, it compounds to ${formatINR(fiveYrSip)} in 5 years.${leakTotal > 0 ? ` Your currently flagged money leaks alone total ${formatINR(leakTotal)}/mo.` : ''}`,
      metrics: [
        { label: '1-Year Cash Saved', value: formatINR(oneYr), tone: 'positive' },
        { label: '3-Year SIP (10%)', value: formatINR(threeYrSip) },
        { label: '5-Year SIP (10%)', value: formatINR(fiveYrSip), tone: 'positive' },
      ],
      rowsTitle: openLeaks.length > 0 ? 'Quickest places to reclaim that amount' : undefined,
      rows: openLeaks.slice(0, 3).map((l) => ({
        label: l.title,
        detail: l.severity === 'high' ? 'High impact' : 'Medium impact',
        value: `${formatINR(l.monthlyAmount)}/mo`,
      })),
      followUps: [
        'Show my biggest money leaks',
        'How is my Money Weather looking?',
      ],
      navigateTo: { label: 'Run full What-If simulator', page: 'simulator' },
    });
  }

  // 4. Safe-to-Spend
  if (/(safe to spend|safe-to-spend|daily budget|daily allowance|spend today|how much can i spend)/.test(lower)) {
    const s = ctx.safeToSpend;
    return makeReply({
      text: `Your Safe-to-Spend balance for the remaining ${s.daysRemaining} days of the cycle is ${formatINR(s.totalSafe)} — about ${formatINR(s.dailySafe)} per day (${formatINR(s.weeklySafe)}/week). This status is ${s.status}.`,
      metrics: [
        { label: 'Total Safe-to-Spend', value: formatINR(s.totalSafe), tone: s.totalSafe > 0 ? 'positive' : 'negative' },
        { label: 'Daily Allowance', value: `${formatINR(s.dailySafe)}/day` },
        { label: 'Weekly Allowance', value: `${formatINR(s.weeklySafe)}/wk` },
      ],
      rowsTitle: 'How it is calculated',
      rows: [
        { label: 'Liquid balance', value: formatINR(s.liquidBalance) },
        { label: 'Upcoming unpaid bills', value: `-${formatINR(s.upcomingBills)}` },
        { label: 'Goal & SIP allocations', value: `-${formatINR(s.goalAllocations)}` },
        { label: 'Protected safety buffer', value: `-${formatINR(s.safetyBuffer)}` },
      ],
      followUps: ['Can I afford a ₹20,000 purchase?', 'List my upcoming bills'],
      navigateTo: { label: 'Adjust Safe-to-Spend inputs', page: 'safe-to-spend' },
    });
  }

  // 5. Money Weather / financial health
  if (/(weather|health|score|how am i doing financially|how healthy)/.test(lower)) {
    const w = ctx.weather;
    const weakest = [...w.factors].sort((a, b) => a.score - b.score)[0];
    return makeReply({
      text: `Your Money Weather is ${w.condition} (${w.score} out of 100). ${w.summary} Your biggest upside right now is ${weakest.label} (${weakest.currentValue} vs. ${weakest.benchmark}).`,
      metrics: [
        { label: 'Condition', value: w.condition, tone: w.score >= 70 ? 'positive' : 'warning' },
        { label: 'Health Score', value: `${w.score} / 100` },
        { label: 'Top Opportunity', value: weakest.label },
      ],
      rowsTitle: '5-factor breakdown',
      rows: w.factors.map((f) => ({
        label: f.label,
        detail: `${f.currentValue} · ${f.status}`,
        value: `${f.score}/100`,
      })),
      followUps: ['What are my biggest money leaks?', 'How am I doing on my savings goals?'],
      navigateTo: { label: 'Open Money Weather report', page: 'weather' },
    });
  }

  // 6. Hidden Money Leaks
  if (/(leak|leaks|waste|wasting|save money|cut down|overspend|overspending)/.test(lower)) {
    const open = ctx.leaks.filter((l) => l.status === 'open');
    const monthly = open.reduce((s, l) => s + l.monthlyAmount, 0);
    if (open.length === 0) {
      return makeReply({
        text: 'All detected money leaks have been addressed or dismissed. Your recurring and discretionary spending looks clean right now.',
        followUps: ['How is my Money Weather looking?', 'Give me a monthly summary'],
      });
    }
    return makeReply({
      text: `I found ${open.length} open spending leaks totaling roughly ${formatINR(monthly)} per month (${formatINR(monthly * 12)}/year). Investing that reclaimed amount at 10% annually would grow to ${formatINRCompact(futureValueMonthlySip(monthly, 0.1, 60))} in 5 years.`,
      metrics: [
        { label: 'Open Leaks', value: `${open.length}` },
        { label: 'Monthly Leak', value: formatINR(monthly), tone: 'warning' },
        { label: 'Annual Impact', value: formatINR(monthly * 12), tone: 'warning' },
      ],
      rowsTitle: 'Detected leaks',
      rows: open.map((l) => ({
        label: l.title,
        detail: l.severity === 'high' ? 'High impact' : l.severity === 'medium' ? 'Medium impact' : 'Low impact',
        value: `${formatINR(l.monthlyAmount)}/mo`,
      })),
      followUps: ['List my active subscriptions', 'What if I save ₹4,000 a month?'],
      navigateTo: { label: 'Inspect Money Leak Detector', page: 'leaks' },
    });
  }

  // 7. Subscriptions & Recurring bills
  if (/(subscription|subscriptions|recurring|upcoming bill|bills|autopay|netflix|spotify)/.test(lower) && !lower.includes('spend on netflix')) {
    const active = ctx.recurring.filter((r) => r.status === 'active');
    const subs = active.filter((r) => r.group === 'subscription');
    const subTotal = subs.reduce((s, r) => s + r.amount, 0);
    const allFixed = active.filter((r) => r.group !== 'investment').reduce((s, r) => s + r.amount, 0);
    const isSubOnly = /subscription|ott|streaming/.test(lower) && !/bill|rent|utility/.test(lower);
    const list = isSubOnly ? subs : active;

    return makeReply({
      text: isSubOnly
        ? `You have ${subs.length} active subscriptions costing ${formatINR(subTotal)}/month (${formatINR(subTotal * 12)}/year).`
        : `I'm tracking ${active.length} active recurring commitments (${formatINR(allFixed)}/mo excluding SIPs, of which ${formatINR(subTotal)}/mo is subscriptions).`,
      metrics: [
        { label: 'Active Subscriptions', value: `${subs.length} (${formatINR(subTotal)}/mo)` },
        { label: 'Annual Subscription Cost', value: formatINR(subTotal * 12) },
        { label: 'Total Fixed Bills', value: `${formatINR(allFixed)}/mo` },
      ],
      rowsTitle: isSubOnly ? 'Active subscriptions' : 'Upcoming recurring items',
      rows: list.slice(0, 6).map((r) => ({
        label: r.merchant,
        detail: `${r.paidThisCycle ? 'Paid this cycle' : `Due ${formatDateShort(r.nextDueDate)}`} · ${r.cadence}`,
        value: formatINR(r.amount),
      })),
      followUps: ['What are my biggest money leaks?', 'What is my Safe-to-Spend today?'],
      navigateTo: { label: 'Manage Bills & Subscriptions', page: 'bills' },
    });
  }

  // 8. Savings Goals
  if (/(goal|goals|emergency fund|japan|macbook|workstation|down payment|home fund)/.test(lower)) {
    const totalSaved = ctx.goals.reduce((s, g) => s + g.currentAmount, 0);
    const totalTarget = ctx.goals.reduce((s, g) => s + g.targetAmount, 0);
    const monthlyAlloc = ctx.goals.reduce((s, g) => s + g.monthlyContribution, 0);
    const specific = ctx.goals.find((g) => lower.includes(g.name.toLowerCase().split(' ')[0]));

    if (specific) {
      const rem = Math.max(0, specific.targetAmount - specific.currentAmount);
      const monthsLeft =
        specific.monthlyContribution > 0 ? Math.ceil(rem / specific.monthlyContribution) : 0;
      const pct = (specific.currentAmount / specific.targetAmount) * 100;
      return makeReply({
        text: `${specific.name} is ${formatPct(pct)} complete (${formatINR(specific.currentAmount)} of ${formatINR(specific.targetAmount)}). At your current contribution of ${formatINR(specific.monthlyContribution)}/month, you'll finish in roughly ${monthsLeft} months.`,
        metrics: [
          { label: 'Saved So Far', value: formatINR(specific.currentAmount), tone: 'positive' },
          { label: 'Remaining', value: formatINR(rem) },
          { label: 'Est. Time Left', value: `${monthsLeft} months` },
        ],
        followUps: ['Show all my savings goals', 'How can I finish my goals faster?'],
        navigateTo: { label: 'Open Savings Goals', page: 'goals' },
      });
    }

    return makeReply({
      text: `Across ${ctx.goals.length} savings goals, you have set aside ${formatINR(totalSaved)} toward ${formatINR(totalTarget)} (${formatPct((totalSaved / Math.max(1, totalTarget)) * 100)} overall), contributing ${formatINR(monthlyAlloc)}/month.`,
      metrics: [
        { label: 'Total Saved', value: formatINR(totalSaved), tone: 'positive' },
        { label: 'Total Target', value: formatINR(totalTarget) },
        { label: 'Monthly Allocation', value: `${formatINR(monthlyAlloc)}/mo` },
      ],
      rowsTitle: 'Goal progress',
      rows: ctx.goals.map((g) => {
        const rem = Math.max(0, g.targetAmount - g.currentAmount);
        const mo = g.monthlyContribution > 0 ? Math.ceil(rem / g.monthlyContribution) : 0;
        return {
          label: g.name,
          detail: `${formatPct((g.currentAmount / g.targetAmount) * 100)} · ~${mo} mo left`,
          value: `${formatINR(g.currentAmount)} / ${formatINR(g.targetAmount)}`,
        };
      }),
      followUps: ['When will I finish my Japan trip goal?', 'What if I save ₹5,000 more a month?'],
      navigateTo: { label: 'Open Savings Goals', page: 'goals' },
    });
  }

  // 9. Payment method comparison (UPI vs Credit Card)
  if (/(upi|credit card|debit card|net banking|payment method)/.test(lower)) {
    const scope = ctx.transactions.filter(
      (t) => t.type === 'expense' && getMonthKey(t.date) === targetMonth
    );
    const byMethod = new Map<string, { amount: number; count: number }>();
    for (const t of scope) {
      const cur = byMethod.get(t.paymentMethod) ?? { amount: 0, count: 0 };
      cur.amount += t.amount;
      cur.count += 1;
      byMethod.set(t.paymentMethod, cur);
    }
    const sorted = Array.from(byMethod.entries()).sort((a, b) => b[1].amount - a[1].amount);
    const top = sorted[0];
    return makeReply({
      text: top
        ? `In ${targetLabel}, ${top[0]} accounted for your highest outflow at ${formatINR(top[1].amount)} across ${top[1].count} transactions.`
        : `No expense transactions found in ${targetLabel}.`,
      rowsTitle: `Outflow by payment method (${targetLabel})`,
      rows: sorted.map(([method, v]) => ({
        label: method,
        detail: `${v.count} transactions`,
        value: formatINR(v.amount),
      })),
      followUps: [`Give me a ${targetLabel} summary`, 'What was my highest expense?'],
    });
  }

  // 10. Specific merchant query (Swiggy, Zomato, Amazon, Blinkit, Uber, Blue Tokai, etc.)
  const uniqueMerchants = Array.from(new Set(ctx.transactions.map((t) => t.merchant)));
  const matchedMerchant = uniqueMerchants.find(
    (m) => m.length >= 3 && lower.includes(m.toLowerCase().split(' ')[0])
  );
  if (matchedMerchant && /(spend|spent|paid|how much|total|orders|transactions|show)/.test(lower)) {
    const firstWord = matchedMerchant.toLowerCase().split(' ')[0];
    const allMatches = ctx.transactions.filter(
      (t) => t.type === 'expense' && t.merchant.toLowerCase().includes(firstWord)
    );
    const monthMatches = allMatches.filter((t) => getMonthKey(t.date) === targetMonth);
    const monthTotal = monthMatches.reduce((s, t) => s + t.amount, 0);
    const sixMonthTotal = allMatches.reduce((s, t) => s + t.amount, 0);

    return makeReply({
      text: `You spent ${formatINR(monthTotal)} at ${matchedMerchant} in ${targetLabel} (${monthMatches.length} transaction${monthMatches.length === 1 ? '' : 's'}). Across all recorded history, your total is ${formatINR(sixMonthTotal)} across ${allMatches.length} transactions.`,
      metrics: [
        { label: `${targetLabel}`, value: formatINR(monthTotal) },
        { label: 'Transactions', value: `${monthMatches.length}` },
        { label: 'All-Time Total', value: formatINR(sixMonthTotal) },
      ],
      rowsTitle: `Recent ${matchedMerchant} entries`,
      rows: (monthMatches.length > 0 ? monthMatches : allMatches).slice(0, 5).map((t) => ({
        label: t.description,
        detail: `${formatDateShort(t.date)} · ${t.paymentMethod}`,
        value: formatINR(t.amount),
      })),
      followUps: [`How much did I spend on food in ${targetLabel}?`, 'Show my biggest money leaks'],
    });
  }

  // 11. Highest / largest expense
  if (/(highest|largest|biggest|most expensive|top expense|top expenses)/.test(lower)) {
    const list = ctx.transactions
      .filter((t) => t.type === 'expense' && t.category !== 'Investments & SIP' && getMonthKey(t.date) === targetMonth)
      .sort((a, b) => b.amount - a.amount);
    const top = list[0];
    return makeReply({
      text: top
        ? `Your largest expense in ${targetLabel} was ${top.merchant} (${top.description}) at ${formatINR(top.amount)} on ${formatDateShort(top.date)}.`
        : `There are no expenses recorded for ${targetLabel}.`,
      rowsTitle: `Top 5 expenses (${targetLabel})`,
      rows: list.slice(0, 5).map((t) => ({
        label: t.merchant,
        detail: `${t.category} · ${formatDateShort(t.date)}`,
        value: formatINR(t.amount),
      })),
      followUps: [`Give me a ${targetLabel} summary`, 'Compare December and November'],
    });
  }

  // 12. Specific category spend
  const matchedCat = CATEGORY_ALIASES.find((c) => c.terms.some((term) => lower.includes(term)));
  if (matchedCat) {
    const scope = ctx.transactions.filter(
      (t) =>
        t.type === 'expense' &&
        t.category === matchedCat.category &&
        getMonthKey(t.date) === targetMonth
    );
    const total = scope.reduce((s, t) => s + t.amount, 0);
    const breakdown = computeCategoryBreakdown(ctx.transactions, targetMonth, true);
    const entry = breakdown.find((b) => b.category === matchedCat.category);
    const deltaNote =
      entry && entry.changePct !== null
        ? ` That is ${formatPct(Math.abs(entry.changePct))} ${entry.changePct >= 0 ? 'higher' : 'lower'} than the previous month (${formatINR(entry.previousAmount)}).`
        : '';

    return makeReply({
      text: `You spent ${formatINR(total)} on ${matchedCat.category} in ${targetLabel} across ${scope.length} transaction${scope.length === 1 ? '' : 's'}.${deltaNote}`,
      metrics: [
        { label: matchedCat.category, value: formatINR(total) },
        { label: 'Share of Outflow', value: formatPct(entry?.share ?? 0) },
        { label: 'Transactions', value: `${scope.length}` },
      ],
      rowsTitle: `Largest ${matchedCat.category} entries`,
      rows: [...scope]
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 5)
        .map((t) => ({
          label: t.merchant,
          detail: `${formatDateShort(t.date)} · ${t.description}`,
          value: formatINR(t.amount),
        })),
      followUps: ['Compare December and November', 'What are my biggest money leaks?'],
    });
  }

  // 12b. Smart Budgets check
  if (/(budget|budgets|over budget|budget limit|allowance left|category limit)/.test(lower)) {
    const over = ctx.budgets.filter((b) => b.status === 'Over budget');
    const near = ctx.budgets.filter((b) => b.status === 'Near limit');
    const totalLimit = ctx.budgets.reduce((s, b) => s + b.monthlyLimit, 0);
    const totalSpent = ctx.budgets.reduce((s, b) => s + b.spent, 0);
    const headline =
      over.length > 0
        ? `You are over budget in ${over.length} ${over.length === 1 ? 'category' : 'categories'} (${over.map((b) => b.category).join(', ')}).`
        : near.length > 0
        ? `No categories are over budget, though ${near.length} are near their warning limit (${near.map((b) => b.category).join(', ')}).`
        : `All ${ctx.budgets.length} tracked budgets are comfortably on track.`;

    return makeReply({
      text: `${headline} Overall you've spent ${formatINR(totalSpent)} of ${formatINR(totalLimit)} (${formatPct(totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0)}) in ${formatMonthLabel(ctx.selectedMonth, true)}.`,
      metrics: [
        { label: 'Total Budget', value: formatINR(totalLimit) },
        { label: 'Spent', value: formatINR(totalSpent) },
        {
          label: 'Over / Near Limit',
          value: `${over.length} / ${near.length}`,
          tone: over.length > 0 ? 'negative' : near.length > 0 ? 'warning' : 'positive',
        },
      ],
      rowsTitle: 'Highest utilization categories',
      rows: ctx.budgets.slice(0, 5).map((b) => ({
        label: b.category,
        detail: `${b.status} · ${formatPct(b.utilizationPct)} used`,
        value: `${formatINR(b.spent)} / ${formatINR(b.monthlyLimit)}`,
      })),
      followUps: ['What are my biggest money leaks?', 'What is my Safe-to-Spend today?'],
      navigateTo: { label: 'Open Smart Budgets', page: 'budgets' },
    });
  }

  // 13. Monthly summary / category breakdown / savings rate / fallback
  const summary =
    ctx.summaries.find((s) => s.monthKey === targetMonth) ??
    ctx.summaries[ctx.summaries.length - 1];
  const breakdown: CategoryBreakdown[] = summary
    ? computeCategoryBreakdown(ctx.transactions, summary.monthKey, false)
    : [];

  if (summary && /(summary|overview|report|breakdown|income|savings rate|spend|spent|status|help|hello|hi)/.test(lower)) {
    return makeReply({
      text: `Here is your ${formatMonthLabel(summary.monthKey, true)} snapshot: you earned ${formatINR(summary.income)}, spent ${formatINR(summary.expenses)} on living costs, and invested ${formatINR(summary.investments)} via SIPs — leaving a net savings rate of ${formatPct(summary.savingsRate)}.`,
      metrics: [
        { label: 'Income', value: formatINR(summary.income), tone: 'positive' },
        { label: 'Living Expenses', value: formatINR(summary.expenses) },
        { label: 'Savings Rate', value: formatPct(summary.savingsRate), tone: summary.savingsRate >= 25 ? 'positive' : 'warning' },
      ],
      rowsTitle: `Top spending categories (${summary.label})`,
      rows: breakdown.slice(0, 5).map((c) => ({
        label: c.category,
        detail: `${c.count} items · ${formatPct(c.share)}`,
        value: formatINR(c.amount),
      })),
      followUps: [
        'How are my budgets looking?',
        'What is my Safe-to-Spend today?',
        'What are my biggest money leaks?',
      ],
    });
  }

  // Helpful general fallback with live headline numbers
  return makeReply({
    text: `I analyzed your live FinPilot ledger for that question. Right now your Money Weather is ${ctx.weather.condition} (${ctx.weather.score}/100), your Safe-to-Spend is ${formatINR(ctx.safeToSpend.totalSafe)}, and in ${summary ? summary.label : targetLabel} your savings rate was ${summary ? formatPct(summary.savingsRate) : '—'}. Try asking about a budget, category, merchant, affordability check, or month comparison.`,
    followUps: [
      'How are my budgets looking?',
      'How much did I spend on food in December?',
      'Can I afford a ₹25,000 phone right now?',
      'What are my biggest money leaks?',
    ],
  });
}

export const STARTER_PROMPTS = [
  'Give me a December financial summary',
  'How are my budgets looking?',
  'How much did I spend on food in December?',
  'Can I afford a ₹25,000 phone right now?',
  'What are my biggest money leaks?',
  'Compare December and November spending',
  'List my active subscriptions',
  'How is my Money Weather looking?',
  'What if I save ₹8,000 more every month?',
  'How am I doing on my savings goals?',
  'How much did I spend via UPI vs credit card?',
];
