import {
  AccountProfile,
  BudgetProgress,
  CategoryBreakdown,
  ExpenseCategory,
  LeakStatus,
  MoneyLeak,
  MoneyWeather,
  MonthlySummary,
  RecurringGroup,
  RecurringItem,
  RecurringStatus,
  SafeToSpendResult,
  SavingsGoal,
  SmartBudget,
  Transaction,
  WeatherCondition,
  WeatherFactor,
} from '../types/finance';
import { CATEGORY_COLORS } from './categorizer';
import {
  addMonthsToKey,
  formatMonthLabel,
  formatMonthShort,
  getMonthKey,
  formatINR,
} from './format';

export const CURRENT_MONTH_KEY = '2027-01';
export const DEFAULT_ANALYSIS_MONTH = '2026-12';

export function getAvailableMonths(transactions: Transaction[]): string[] {
  const set = new Set<string>();
  for (const t of transactions) {
    set.add(getMonthKey(t.date));
  }
  return Array.from(set).sort((a, b) => (a < b ? 1 : -1));
}

export function computeMonthlySummaries(transactions: Transaction[]): MonthlySummary[] {
  const map = new Map<
    string,
    { income: number; expenses: number; investments: number; count: number }
  >();

  for (const t of transactions) {
    const mk = getMonthKey(t.date);
    const entry = map.get(mk) ?? { income: 0, expenses: 0, investments: 0, count: 0 };
    entry.count += 1;
    if (t.type === 'income') {
      entry.income += t.amount;
    } else if (t.category === 'Investments & SIP') {
      entry.investments += t.amount;
    } else {
      entry.expenses += t.amount;
    }
    map.set(mk, entry);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([monthKey, v]) => {
      const netSavings = v.income - v.expenses;
      const cashSurplus = v.income - v.expenses - v.investments;
      const savingsRate = v.income > 0 ? Math.max(-100, (netSavings / v.income) * 100) : 0;
      return {
        monthKey,
        label: formatMonthLabel(monthKey),
        shortLabel: formatMonthShort(monthKey),
        income: v.income,
        expenses: v.expenses,
        investments: v.investments,
        netSavings,
        cashSurplus,
        savingsRate,
        transactionCount: v.count,
      };
    });
}

export function computeCategoryBreakdown(
  transactions: Transaction[],
  monthKey: string,
  includeInvestments = false
): CategoryBreakdown[] {
  const prevMonthKey = addMonthsToKey(monthKey, -1);
  const currentMap = new Map<ExpenseCategory, { amount: number; count: number }>();
  const prevMap = new Map<ExpenseCategory, number>();

  for (const t of transactions) {
    if (t.type !== 'expense') continue;
    const cat = t.category as ExpenseCategory;
    if (!includeInvestments && cat === 'Investments & SIP') continue;
    const mk = getMonthKey(t.date);
    if (mk === monthKey) {
      const cur = currentMap.get(cat) ?? { amount: 0, count: 0 };
      cur.amount += t.amount;
      cur.count += 1;
      currentMap.set(cat, cur);
    } else if (mk === prevMonthKey) {
      prevMap.set(cat, (prevMap.get(cat) ?? 0) + t.amount);
    }
  }

  const total = Array.from(currentMap.values()).reduce((sum, v) => sum + v.amount, 0);

  return Array.from(currentMap.entries())
    .map(([category, v]) => {
      const previousAmount = prevMap.get(category) ?? 0;
      const changePct =
        previousAmount > 0 ? ((v.amount - previousAmount) / previousAmount) * 100 : null;
      return {
        category,
        amount: v.amount,
        share: total > 0 ? (v.amount / total) * 100 : 0,
        count: v.count,
        color: CATEGORY_COLORS[category] ?? '#64748B',
        previousAmount,
        changePct,
      };
    })
    .sort((a, b) => b.amount - a.amount);
}

const RECURRING_CATEGORIES = new Set<ExpenseCategory>([
  'Subscriptions',
  'Utilities & Bills',
  'Housing & Rent',
  'Investments & SIP',
]);

const KNOWN_RECURRING_MERCHANTS = new Set([
  'cult.fit',
  'netflix india',
  'spotify india',
  'youtube premium',
  'apple icloud+',
  'amazon prime',
  'jiohotstar',
  'act fibernet',
  'airtel postpaid',
  'bescom',
  'prestige residency',
  'mygate society',
  'zerodha coin',
]);

function classifyRecurringGroup(category: ExpenseCategory, merchant: string): RecurringGroup {
  if (category === 'Investments & SIP') return 'investment';
  if (category === 'Subscriptions' || merchant.toLowerCase().includes('cult.fit')) {
    return 'subscription';
  }
  return 'utility';
}

export function detectRecurringItems(
  transactions: Transaction[],
  statusOverrides: Record<string, RecurringStatus>,
  paidOverrides: Record<string, boolean>,
  manualItems: RecurringItem[]
): RecurringItem[] {
  // Group expenses by normalized merchant + description fingerprint for split SIPs
  const groups = new Map<string, Transaction[]>();

  for (const t of transactions) {
    if (t.type !== 'expense') continue;
    const mLower = t.merchant.trim().toLowerCase();
    const key =
      t.category === 'Investments & SIP'
        ? `${mLower}::${t.description.trim().toLowerCase()}`
        : mLower;
    const arr = groups.get(key) ?? [];
    arr.push(t);
    groups.set(key, arr);
  }

  const detected: RecurringItem[] = [];

  for (const [key, list] of groups.entries()) {
    const byMonth = new Map<string, Transaction[]>();
    for (const t of list) {
      const mk = getMonthKey(t.date);
      const arr = byMonth.get(mk) ?? [];
      arr.push(t);
      byMonth.set(mk, arr);
    }

    const distinctMonths = Array.from(byMonth.keys()).sort();
    if (distinctMonths.length < 3) continue;

    // Average ~1 occurrence per active month (filters out frequent Swiggy/Blinkit/Uber)
    const avgPerMonth = list.length / distinctMonths.length;
    if (avgPerMonth > 1.35) continue;

    const sorted = [...list].sort((a, b) => (a.date < b.date ? -1 : 1));
    const latest = sorted[sorted.length - 1];
    const cat = latest.category as ExpenseCategory;
    const mLower = latest.merchant.trim().toLowerCase();

    // Must be recurring category, known merchant, or tight amount consistency
    const amounts = sorted.map((t) => t.amount);
    const mean = amounts.reduce((s, a) => s + a, 0) / amounts.length;
    const maxDev = Math.max(...amounts.map((a) => Math.abs(a - mean))) / (mean || 1);

    if (!RECURRING_CATEGORIES.has(cat) && !KNOWN_RECURRING_MERCHANTS.has(mLower) && maxDev > 0.15) {
      continue;
    }

    const priorAmounts = sorted.slice(0, -1).map((t) => t.amount);
    const priorAvg =
      priorAmounts.length > 0
        ? priorAmounts.reduce((s, a) => s + a, 0) / priorAmounts.length
        : latest.amount;
    const priceCreepDelta =
      cat !== 'Utilities & Bills' || latest.merchant.toLowerCase().includes('fibernet') || latest.merchant.toLowerCase().includes('postpaid')
        ? Math.round(latest.amount - priorAvg)
        : 0;

    // Median due day
    const days = sorted.map((t) => Number(t.date.slice(8, 10))).sort((a, b) => a - b);
    const dueDay = days[Math.floor(days.length / 2)];
    const paidInCurrent = sorted.some((t) => getMonthKey(t.date) === CURRENT_MONTH_KEY);
    const id = `rec-${key.replace(/[^a-z0-9]+/g, '-')}`;
    const paidThisCycle = paidOverrides[id] ?? paidInCurrent;

    const nextMonth = paidThisCycle ? addMonthsToKey(CURRENT_MONTH_KEY, 1) : CURRENT_MONTH_KEY;
    const clampedDay = Math.min(dueDay, 28);
    const nextDueDate = `${nextMonth}-${String(clampedDay).padStart(2, '0')}`;

    const labelMerchant =
      cat === 'Investments & SIP'
        ? latest.description.replace(/\s*—\s*AutoPay$/i, '').trim()
        : latest.merchant;

    detected.push({
      id,
      merchant: labelMerchant,
      category: cat,
      group: classifyRecurringGroup(cat, latest.merchant),
      amount: latest.amount,
      previousAmount: Math.round(priorAvg),
      cadence: 'Monthly',
      dueDay,
      nextDueDate,
      lastPaidDate: latest.date,
      paymentMethod: latest.paymentMethod,
      occurrences: distinctMonths.length,
      status: statusOverrides[id] ?? 'active',
      paidThisCycle,
      priceCreepDelta: priceCreepDelta >= 50 ? priceCreepDelta : 0,
    });
  }

  const combined = [...detected, ...manualItems].map((item) => ({
    ...item,
    status: statusOverrides[item.id] ?? item.status,
    paidThisCycle: paidOverrides[item.id] ?? item.paidThisCycle,
  }));

  return combined.sort((a, b) => {
    if (a.paidThisCycle !== b.paidThisCycle) return a.paidThisCycle ? 1 : -1;
    return a.nextDueDate.localeCompare(b.nextDueDate);
  });
}

export function computeSafeToSpend(
  profile: AccountProfile,
  recurring: RecurringItem[],
  goals: SavingsGoal[]
): SafeToSpendResult {
  const upcomingBills = recurring
    .filter((r) => r.status === 'active' && !r.paidThisCycle && r.group !== 'investment')
    .reduce((s, r) => s + r.amount, 0);

  const upcomingSips = recurring
    .filter((r) => r.status === 'active' && !r.paidThisCycle && r.group === 'investment')
    .reduce((s, r) => s + r.amount, 0);

  const goalMonthly = goals.reduce((s, g) => s + g.monthlyContribution, 0);
  const goalAllocations = Math.max(goalMonthly, upcomingSips);

  const totalSafe =
    profile.liquidBalance +
    profile.expectedRemainingIncome -
    upcomingBills -
    goalAllocations -
    profile.safetyBuffer;

  const daysRemaining = Math.max(1, profile.cycleDaysRemaining);
  const dailySafe = totalSafe / daysRemaining;
  const weeklySafe = dailySafe * Math.min(7, daysRemaining);

  const status: SafeToSpendResult['status'] =
    dailySafe >= 1500 ? 'Comfortable' : dailySafe >= 800 ? 'Balanced' : 'Tight';

  return {
    liquidBalance: profile.liquidBalance,
    expectedIncome: profile.expectedRemainingIncome,
    upcomingBills,
    goalAllocations,
    safetyBuffer: profile.safetyBuffer,
    totalSafe,
    dailySafe,
    weeklySafe,
    daysRemaining,
    status,
  };
}

export function futureValueMonthlySip(monthlyAmount: number, annualRate: number, months: number): number {
  if (monthlyAmount <= 0 || months <= 0) return 0;
  if (annualRate <= 0) return monthlyAmount * months;
  const r = annualRate / 12;
  return monthlyAmount * ((Math.pow(1 + r, months) - 1) / r) * (1 + r);
}

export function detectMoneyLeaks(
  transactions: Transaction[],
  recurring: RecurringItem[],
  leakStatuses: Record<string, LeakStatus>,
  referenceMonth = DEFAULT_ANALYSIS_MONTH
): MoneyLeak[] {
  const leaks: MoneyLeak[] = [];
  const monthTx = transactions.filter(
    (t) => t.type === 'expense' && getMonthKey(t.date) === referenceMonth
  );

  // 1. Frequent small food delivery & café orders
  const foodMicro = monthTx.filter(
    (t) => t.category === 'Food & Dining' && t.amount <= 650
  );
  if (foodMicro.length >= 6) {
    const total = foodMicro.reduce((s, t) => s + t.amount, 0);
    const addressable = Math.round(total * 0.45); // Realistic 45% trim
    const merchants = Array.from(new Set(foodMicro.map((t) => t.merchant)));
    leaks.push({
      id: 'leak-food-micro',
      title: 'Frequent food delivery and café micro-spends',
      kind: 'micro-spend',
      severity: addressable >= 2000 ? 'high' : 'medium',
      monthlyAmount: addressable,
      annualAmount: addressable * 12,
      fiveYearSipValue: Math.round(futureValueMonthlySip(addressable, 0.1, 60)),
      summary: `${foodMicro.length} orders under ₹650 added up to ${formatINR(total)} in ${formatMonthLabel(referenceMonth)}.`,
      evidence: `Across ${merchants.slice(0, 4).join(', ')}, averaging ${formatINR(total / foodMicro.length)} per order.`,
      recommendation: 'Trimming 4–5 small orders each month frees roughly 45% of this spend without cutting weekend dining.',
      merchants,
      status: leakStatuses['leak-food-micro'] ?? 'open',
    });
  }

  // 2. Frequent small quick-commerce runs (Blinkit/Zepto/Instamart)
  const quickMerchants = ['blinkit', 'zepto', 'instamart'];
  const quickRuns = monthTx.filter((t) =>
    quickMerchants.some((q) => t.merchant.toLowerCase().includes(q) || t.description.toLowerCase().includes(q))
  );
  if (quickRuns.length >= 5) {
    const total = quickRuns.reduce((s, t) => s + t.amount, 0);
    const addressable = Math.round(total * 0.3);
    const merchants = Array.from(new Set(quickRuns.map((t) => t.merchant)));
    leaks.push({
      id: 'leak-quick-commerce',
      title: 'Fragmented quick-commerce grocery runs',
      kind: 'convenience',
      severity: addressable >= 1000 ? 'medium' : 'low',
      monthlyAmount: addressable,
      annualAmount: addressable * 12,
      fiveYearSipValue: Math.round(futureValueMonthlySip(addressable, 0.1, 60)),
      summary: `${quickRuns.length} instant-delivery orders totaled ${formatINR(total)} in ${formatMonthLabel(referenceMonth)}.`,
      evidence: `Average basket size was ${formatINR(total / quickRuns.length)}, increasing handling fees and impulse add-ons.`,
      recommendation: 'Batching essentials into two planned weekly baskets can reduce impulse and delivery overhead by ~30%.',
      merchants,
      status: leakStatuses['leak-quick-commerce'] ?? 'open',
    });
  }

  // 3. Overlapping streaming & entertainment subscriptions
  const activeSubs = recurring.filter(
    (r) => r.status === 'active' && r.category === 'Subscriptions'
  );
  const streamingKeywords = ['netflix', 'prime', 'hotstar', 'youtube', 'spotify'];
  const streamingSubs = activeSubs.filter((s) =>
    streamingKeywords.some((k) => s.merchant.toLowerCase().includes(k))
  );
  if (streamingSubs.length >= 4) {
    const total = streamingSubs.reduce((s, r) => s + r.amount, 0);
    const sorted = [...streamingSubs].sort((a, b) => a.amount - b.amount);
    const addressable = sorted.slice(0, 2).reduce((s, r) => s + r.amount, 0) + 299;
    leaks.push({
      id: 'leak-streaming-overlap',
      title: 'Overlapping streaming subscriptions',
      kind: 'subscription-overlap',
      severity: 'medium',
      monthlyAmount: Math.min(addressable, Math.round(total * 0.45)),
      annualAmount: Math.min(addressable, Math.round(total * 0.45)) * 12,
      fiveYearSipValue: Math.round(
        futureValueMonthlySip(Math.min(addressable, Math.round(total * 0.45)), 0.1, 60)
      ),
      summary: `${streamingSubs.length} active video and audio plans are billed concurrently (${formatINR(total)}/mo).`,
      evidence: `Active: ${streamingSubs.map((s) => `${s.merchant} (${formatINR(s.amount)})`).join(', ')}.`,
      recommendation: 'Rotate 2 video platforms per quarter instead of keeping all 5 active year-round.',
      merchants: streamingSubs.map((s) => s.merchant),
      status: leakStatuses['leak-streaming-overlap'] ?? 'open',
    });
  }

  // 4. Silent subscription & bill price creep
  const crept = recurring.filter((r) => r.status === 'active' && r.priceCreepDelta >= 75);
  if (crept.length > 0) {
    const totalCreep = crept.reduce((s, r) => s + r.priceCreepDelta, 0);
    leaks.push({
      id: 'leak-price-creep',
      title: 'Silent recurring bill price increases',
      kind: 'price-creep',
      severity: totalCreep >= 250 ? 'medium' : 'low',
      monthlyAmount: totalCreep,
      annualAmount: totalCreep * 12,
      fiveYearSipValue: Math.round(futureValueMonthlySip(totalCreep, 0.1, 60)),
      summary: `${crept.length} recurring charges quietly rose above their earlier average by ${formatINR(totalCreep)}/mo.`,
      evidence: crept
        .map(
          (r) =>
            `${r.merchant}: ${formatINR(r.previousAmount ?? r.amount - r.priceCreepDelta)} → ${formatINR(r.amount)} (+${formatINR(r.priceCreepDelta)})`
        )
        .join(' · '),
      recommendation: 'Review your active plan tiers or switch to discounted annual billing to lock in lower rates.',
      merchants: crept.map((r) => r.merchant),
      status: leakStatuses['leak-price-creep'] ?? 'open',
    });
  }

  // 5. Category surge vs prior 3-month average (Shopping / Entertainment)
  const priorKeys = [1, 2, 3].map((i) => addMonthsToKey(referenceMonth, -i));
  for (const cat of ['Shopping', 'Entertainment'] as ExpenseCategory[]) {
    const curAmt = monthTx.filter((t) => t.category === cat).reduce((s, t) => s + t.amount, 0);
    const priorTotals = priorKeys.map((pk) =>
      transactions
        .filter((t) => t.type === 'expense' && t.category === cat && getMonthKey(t.date) === pk)
        .reduce((s, t) => s + t.amount, 0)
    );
    const validPrior = priorTotals.filter((v) => v > 0);
    if (validPrior.length < 2) continue;
    const avgPrior = validPrior.reduce((s, v) => s + v, 0) / validPrior.length;
    if (curAmt > avgPrior * 1.35 && curAmt - avgPrior >= 1500) {
      const surge = Math.round(curAmt - avgPrior);
      const id = `leak-surge-${cat.toLowerCase().replace(/[^a-z]+/g, '-')}`;
      leaks.push({
        id,
        title: `${cat} spend surged above your 3-month baseline`,
        kind: 'category-spike',
        severity: surge >= 5000 ? 'high' : 'medium',
        monthlyAmount: Math.round(surge * 0.5),
        annualAmount: Math.round(surge * 0.5) * 12,
        fiveYearSipValue: Math.round(futureValueMonthlySip(Math.round(surge * 0.5), 0.1, 60)),
        summary: `${formatINR(curAmt)} spent in ${formatMonthLabel(referenceMonth)} vs. ${formatINR(avgPrior)} 3-month average (+${Math.round(((curAmt - avgPrior) / avgPrior) * 100)}%).`,
        evidence: `Excess of ${formatINR(surge)} above typical pace; half is shown as recurring-risk drift if unchecked.`,
        recommendation: `Set a soft monthly cap of ${formatINR(Math.round(avgPrior * 1.05))} for ${cat} next cycle.`,
        merchants: Array.from(new Set(monthTx.filter((t) => t.category === cat).map((t) => t.merchant))),
        status: leakStatuses[id] ?? 'open',
      });
    }
  }

  return leaks.sort((a, b) => {
    if (a.status !== b.status) {
      if (a.status === 'open') return -1;
      if (b.status === 'open') return 1;
    }
    return b.monthlyAmount - a.monthlyAmount;
  });
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function scoreToCondition(score: number): {
  condition: WeatherCondition;
  headline: string;
  summary: string;
} {
  if (score >= 85) {
    return {
      condition: 'Clear Skies',
      headline: 'Strong financial momentum with healthy buffers',
      summary: 'Your savings pace, fixed costs, and emergency runway are all comfortably aligned with target benchmarks.',
    };
  }
  if (score >= 70) {
    return {
      condition: 'Mostly Sunny',
      headline: 'Steady cash flow with minor leaks to tighten',
      summary: 'Core fundamentals are solid. Plugging small recurring leaks and capping discretionary spikes will push you to Clear Skies.',
    };
  }
  if (score >= 55) {
    return {
      condition: 'Partly Cloudy',
      headline: 'Balanced overall, watch discretionary drift',
      summary: 'You are covering commitments, though trimming variable spending and boosting your emergency buffer will improve resilience.',
    };
  }
  if (score >= 40) {
    return {
      condition: 'Overcast',
      headline: 'Tight margin between income and outflow',
      summary: 'Fixed obligations or recent spikes are squeezing savings capacity. Focus on pausing optional subscriptions and protecting liquidity.',
    };
  }
  return {
    condition: 'Storm Warning',
    headline: 'Elevated cash-flow pressure requires attention',
    summary: 'Expenses are outpacing healthy benchmarks. Pause non-essential spending and rebuild your safety buffer first.',
  };
}

export function computeMoneyWeather(
  summaries: MonthlySummary[],
  profile: AccountProfile,
  goals: SavingsGoal[],
  recurring: RecurringItem[],
  leaks: MoneyLeak[]
): MoneyWeather {
  // Use completed months (exclude partial Jan 1 unless no others)
  const completed = summaries.filter((s) => s.monthKey !== CURRENT_MONTH_KEY && s.income > 0);
  const recent = completed.slice(-3);
  const avgIncome =
    recent.length > 0 ? recent.reduce((s, m) => s + m.income, 0) / recent.length : 145000;
  const avgExpenses =
    recent.length > 0 ? recent.reduce((s, m) => s + m.expenses, 0) / recent.length : 95000;

  // 1. Savings rate (target >= 25%)
  const savingsRate = avgIncome > 0 ? ((avgIncome - avgExpenses) / avgIncome) * 100 : 0;
  const savingsScore = Math.round(clamp((savingsRate / 30) * 100, 10, 100));

  // 2. Fixed cost ratio (active non-investment recurring / avgIncome, target <= 40-50%)
  const fixedMonthly = recurring
    .filter((r) => r.status === 'active' && r.group !== 'investment')
    .reduce((s, r) => s + r.amount, 0);
  const fixedRatio = avgIncome > 0 ? (fixedMonthly / avgIncome) * 100 : 0;
  const fixedScore = Math.round(clamp(100 - Math.max(0, fixedRatio - 30) * 2.1, 15, 100));

  // 3. Emergency runway (liquidBalance + emergency goal / avgExpenses, target >= 6 months)
  const emergencyGoal = goals.find((g) => g.name.toLowerCase().includes('emergency'));
  const runwayPool = profile.liquidBalance + (emergencyGoal?.currentAmount ?? 0);
  const runwayMonths = avgExpenses > 0 ? runwayPool / avgExpenses : 0;
  const runwayScore = Math.round(clamp((runwayMonths / 6) * 100, 10, 100));

  // 4. Spending stability (coefficient of variation over last 4 completed months)
  const stabilitySample = completed.slice(-4).map((m) => m.expenses);
  let cvPct = 8;
  if (stabilitySample.length >= 2) {
    const mean = stabilitySample.reduce((s, v) => s + v, 0) / stabilitySample.length;
    const variance =
      stabilitySample.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / stabilitySample.length;
    cvPct = mean > 0 ? (Math.sqrt(variance) / mean) * 100 : 0;
  }
  const stabilityScore = Math.round(clamp(100 - Math.max(0, cvPct - 5) * 3.5, 20, 100));

  // 5. Money leak control (open monthly leaks / avgIncome, target <= 2.5%)
  const openLeaksMonthly = leaks
    .filter((l) => l.status === 'open')
    .reduce((s, l) => s + l.monthlyAmount, 0);
  const leakRatio = avgIncome > 0 ? (openLeaksMonthly / avgIncome) * 100 : 0;
  const leakScore = Math.round(clamp(100 - leakRatio * 10, 15, 100));

  const factors: WeatherFactor[] = [
    {
      id: 'savings-rate',
      label: 'Savings Rate',
      score: savingsScore,
      weight: 0.3,
      currentValue: `${savingsRate.toFixed(1)}%`,
      benchmark: 'Target 25%+',
      status: savingsScore >= 75 ? 'Strong' : savingsScore >= 55 ? 'Fair' : 'Needs attention',
      tip:
        savingsRate >= 25
          ? 'You consistently retain over a quarter of income across cash and SIPs.'
          : 'Redirecting 5% of discretionary spend into SIPs lifts this factor rapidly.',
    },
    {
      id: 'fixed-ratio',
      label: 'Fixed Cost Ratio',
      score: fixedScore,
      weight: 0.2,
      currentValue: `${fixedRatio.toFixed(1)}%`,
      benchmark: 'Target under 45%',
      status: fixedScore >= 75 ? 'Strong' : fixedScore >= 55 ? 'Fair' : 'Needs attention',
      tip: `${formatINR(fixedMonthly)}/mo goes to rent, utilities, and active subscriptions.`,
    },
    {
      id: 'runway',
      label: 'Emergency Runway',
      score: runwayScore,
      weight: 0.25,
      currentValue: `${runwayMonths.toFixed(1)} months`,
      benchmark: 'Target 6 months',
      status: runwayScore >= 75 ? 'Strong' : runwayScore >= 55 ? 'Fair' : 'Needs attention',
      tip:
        runwayMonths >= 6
          ? 'Your emergency reserves comfortably cover 6+ months of living expenses.'
          : `Add ${formatINR(Math.max(0, 6 * avgExpenses - runwayPool))} more to reach a full 6-month cushion.`,
    },
    {
      id: 'stability',
      label: 'Spending Stability',
      score: stabilityScore,
      weight: 0.1,
      currentValue: `±${cvPct.toFixed(1)}%`,
      benchmark: 'Target under 12%',
      status: stabilityScore >= 75 ? 'Strong' : stabilityScore >= 55 ? 'Fair' : 'Needs attention',
      tip: 'Measures month-to-month swing in living expenses over the last 4 full cycles.',
    },
    {
      id: 'leak-control',
      label: 'Leak Control',
      score: leakScore,
      weight: 0.15,
      currentValue: `${formatINR(openLeaksMonthly)}/mo`,
      benchmark: 'Target under 2.5% of income',
      status: leakScore >= 75 ? 'Strong' : leakScore >= 55 ? 'Fair' : 'Needs attention',
      tip:
        openLeaksMonthly > 0
          ? `Addressing flagged leaks (${leakRatio.toFixed(1)}% of income) improves your score by ~${Math.round((100 - leakScore) * 0.15)} pts.`
          : 'No open money leaks detected — crisp spending hygiene.',
    },
  ];

  const totalScore = Math.round(factors.reduce((sum, f) => sum + f.score * f.weight, 0));
  const meta = scoreToCondition(totalScore);

  const history = completed.slice(-6).map((m, idx) => {
    const mSavScore = clamp((m.savingsRate / 30) * 100, 15, 100);
    const mFixedScore = m.income > 0 ? clamp(100 - Math.max(0, (fixedMonthly / m.income) * 100 - 30) * 2.1, 20, 100) : 70;
    const mRunway = clamp(((runwayPool - (completed.length - 1 - idx) * 12000) / Math.max(1, m.expenses)) / 6 * 100, 20, 100);
    const mScore = Math.round(mSavScore * 0.4 + mFixedScore * 0.25 + mRunway * 0.25 + leakScore * 0.1);
    return {
      month: m.shortLabel,
      score: clamp(mScore, 25, 98),
      savingsRate: Math.round(m.savingsRate * 10) / 10,
    };
  });

  return {
    score: totalScore,
    condition: meta.condition,
    headline: meta.headline,
    summary: meta.summary,
    factors,
    history,
  };
}

export interface SimulationPoint {
  monthIndex: number;
  label: string;
  baseline: number;
  simulated: number;
  difference: number;
}

export function runWhatIfSimulation(params: {
  startingWealth: number;
  baselineMonthlySavings: number;
  monthlyIncomeDelta: number;
  monthlyExpenseDelta: number; // negative means cutting spending
  newMonthlyEmi: number;
  oneTimePurchase: number;
  horizonMonths: number;
  annualReturnPct: number;
}): {
  points: SimulationPoint[];
  newMonthlySavings: number;
  monthlyDelta: number;
  endBaseline: number;
  endSimulated: number;
  endDifference: number;
} {
  const r = params.annualReturnPct / 100 / 12;
  const monthlyDelta =
    params.monthlyIncomeDelta - params.monthlyExpenseDelta - params.newMonthlyEmi;
  const newMonthlySavings = params.baselineMonthlySavings + monthlyDelta;

  let baseBal = params.startingWealth;
  let simBal = Math.max(0, params.startingWealth - params.oneTimePurchase);

  const points: SimulationPoint[] = [
    {
      monthIndex: 0,
      label: 'Now',
      baseline: Math.round(baseBal),
      simulated: Math.round(simBal),
      difference: Math.round(simBal - baseBal),
    },
  ];

  for (let m = 1; m <= params.horizonMonths; m++) {
    baseBal = baseBal * (1 + r) + params.baselineMonthlySavings;
    simBal = simBal * (1 + r) + newMonthlySavings;
    const step = params.horizonMonths <= 12 ? 1 : params.horizonMonths <= 36 ? 3 : 6;
    if (m % step === 0 || m === params.horizonMonths) {
      const mk = addMonthsToKey(CURRENT_MONTH_KEY, m);
      points.push({
        monthIndex: m,
        label: params.horizonMonths <= 12 ? formatMonthShort(mk) : `Yr ${(m / 12).toFixed(m % 12 === 0 ? 0 : 1)}`,
        baseline: Math.round(baseBal),
        simulated: Math.round(simBal),
        difference: Math.round(simBal - baseBal),
      });
    }
  }

  return {
    points,
    newMonthlySavings: Math.round(newMonthlySavings),
    monthlyDelta: Math.round(monthlyDelta),
    endBaseline: Math.round(baseBal),
    endSimulated: Math.round(simBal),
    endDifference: Math.round(simBal - baseBal),
  };
}

export function computeBudgetProgress(
  transactions: Transaction[],
  budgets: SmartBudget[],
  selectedMonth: string,
  warningThresholdPct = 80
): BudgetProgress[] {
  const refMonth = selectedMonth === CURRENT_MONTH_KEY ? DEFAULT_ANALYSIS_MONTH : selectedMonth;
  const trailingMonths = [0, 1, 2].map((offset) => addMonthsToKey(refMonth, -offset));

  return budgets
    .map((b) => {
      const currentTx = transactions.filter(
        (t) =>
          t.type === 'expense' &&
          t.category === b.category &&
          getMonthKey(t.date) === selectedMonth
      );
      const spent = currentTx.reduce((s, t) => s + t.amount, 0);

      const trailingTotals = trailingMonths.map((mk) =>
        transactions
          .filter(
            (t) => t.type === 'expense' && t.category === b.category && getMonthKey(t.date) === mk
          )
          .reduce((s, t) => s + t.amount, 0)
      );
      const nonZero = trailingTotals.filter((v) => v > 0);
      const threeMonthAvg =
        nonZero.length > 0 ? Math.round(nonZero.reduce((s, v) => s + v, 0) / nonZero.length) : 0;

      // Suggested smart limit: trim 5% on discretionary categories, keep steady on fixed essentials, round to nearest ₹500
      const isFixed =
        b.category === 'Housing & Rent' ||
        b.category === 'Utilities & Bills' ||
        b.category === 'Subscriptions';
      const rawSuggestion = threeMonthAvg > 0 ? threeMonthAvg * (isFixed ? 1.02 : 0.95) : b.monthlyLimit;
      const suggestedLimit = Math.max(500, Math.round(rawSuggestion / 500) * 500);

      const remaining = b.monthlyLimit - spent;
      const utilizationPct = b.monthlyLimit > 0 ? (spent / b.monthlyLimit) * 100 : 0;
      const status: BudgetProgress['status'] =
        utilizationPct > 100
          ? 'Over budget'
          : utilizationPct >= warningThresholdPct
          ? 'Near limit'
          : 'On track';

      return {
        category: b.category,
        color: CATEGORY_COLORS[b.category] ?? '#64748B',
        monthlyLimit: b.monthlyLimit,
        spent,
        remaining,
        utilizationPct,
        threeMonthAvg,
        suggestedLimit,
        transactionCount: currentTx.length,
        status,
      };
    })
    .sort((a, b) => b.utilizationPct - a.utilizationPct);
}

