import {
  AccountProfile,
  AppPreferences,
  SavingsGoal,
  SmartBudget,
  Transaction,
} from '../types/finance';

export const USER_AVATAR_URL = '/src/assets/images/avatar_finpilot_user_1798793006429.jpg';

export const INITIAL_PROFILE: AccountProfile = {
  name: 'Ananya Deshmukh',
  role: 'Personal Account',
  city: 'Bengaluru',
  liquidBalance: 168500,
  safetyBuffer: 25000,
  expectedRemainingIncome: 0,
  cycleDaysRemaining: 30,
};

export const INITIAL_PREFERENCES: AppPreferences = {
  warningThresholdPct: 80,
  autoCategorizeEnabled: true,
  defaultMonth: '2026-12',
  showCompactAmounts: false,
};

export const INITIAL_BUDGETS: SmartBudget[] = [
  { category: 'Housing & Rent', monthlyLimit: 32000 },
  { category: 'Food & Dining', monthlyLimit: 6500 },
  { category: 'Groceries', monthlyLimit: 7500 },
  { category: 'Transport', monthlyLimit: 4500 },
  { category: 'Utilities & Bills', monthlyLimit: 4500 },
  { category: 'Subscriptions', monthlyLimit: 2000 },
  { category: 'Shopping', monthlyLimit: 10000 },
  { category: 'Health & Fitness', monthlyLimit: 4000 },
  { category: 'Entertainment', monthlyLimit: 3500 },
  { category: 'Travel', monthlyLimit: 8000 },
  { category: 'Personal Care', monthlyLimit: 2000 },
  { category: 'Education', monthlyLimit: 2000 },
];

export const INITIAL_GOALS: SavingsGoal[] = [
  {
    id: 'goal-emergency',
    name: 'Emergency Fund',
    category: 'Safety Net',
    targetAmount: 480000,
    currentAmount: 345000,
    monthlyContribution: 15000,
    targetDate: '2027-10',
  },
  {
    id: 'goal-japan',
    name: 'Japan Autumn Trip',
    category: 'Travel',
    targetAmount: 260000,
    currentAmount: 118000,
    monthlyContribution: 12000,
    targetDate: '2027-11',
  },
  {
    id: 'goal-macbook',
    name: 'Workstation Upgrade',
    category: 'Equipment',
    targetAmount: 185000,
    currentAmount: 142000,
    monthlyContribution: 8000,
    targetDate: '2027-06',
  },
  {
    id: 'goal-home',
    name: 'Home Down Payment',
    category: 'Property',
    targetAmount: 1800000,
    currentAmount: 710000,
    monthlyContribution: 20000,
    targetDate: '2031-03',
  },
];

let seq = 1;
function tx(
  date: string,
  merchant: string,
  description: string,
  amount: number,
  type: Transaction['type'],
  category: Transaction['category'],
  paymentMethod: Transaction['paymentMethod'],
  note?: string
): Transaction {
  return {
    id: `tx-${seq++}`,
    date,
    merchant,
    description,
    amount,
    type,
    category,
    paymentMethod,
    note,
  };
}

function buildMonthBaseline(
  ym: string,
  opts: {
    salary: number;
    freelance?: number;
    dividend?: number;
    electricity: number;
    netflix: number;
    act: number;
    groceryBase: number;
    foodMultiplier: number;
    shoppingExtra?: { day: number; merchant: string; desc: string; amt: number }[];
    travel?: { day: number; merchant: string; desc: string; amt: number }[];
    entertainment?: { day: number; merchant: string; desc: string; amt: number }[];
    health?: { day: number; merchant: string; desc: string; amt: number }[];
  }
): Transaction[] {
  const list: Transaction[] = [
    tx(`${ym}-01`, 'Kiteworks India', 'Monthly Salary Credit — NEFT', opts.salary, 'income', 'Salary', 'Net Banking'),
    tx(`${ym}-02`, 'Prestige Residency', 'House Rent — Indiranagar 2BHK', 28000, 'expense', 'Housing & Rent', 'Net Banking'),
    tx(`${ym}-03`, 'Zerodha Coin', 'Nifty 50 Index SIP — AutoPay', 15000, 'expense', 'Investments & SIP', 'Auto-Debit'),
    tx(`${ym}-05`, 'Zerodha Coin', 'Parag Parikh Flexi Cap SIP', 8000, 'expense', 'Investments & SIP', 'Auto-Debit'),
    tx(`${ym}-05`, 'MyGate Society', 'Apartment Maintenance Dues', 3200, 'expense', 'Housing & Rent', 'UPI'),
    tx(`${ym}-06`, 'Airtel Postpaid', 'Airtel Postpaid Mobile Plan', 706, 'expense', 'Utilities & Bills', 'Auto-Debit'),
    tx(`${ym}-08`, 'ACT Fibernet', 'ACT Fibernet 300 Mbps Broadband', opts.act, 'expense', 'Utilities & Bills', 'Auto-Debit'),
    tx(`${ym}-10`, 'Netflix India', 'Netflix Standard Monthly Plan', opts.netflix, 'expense', 'Subscriptions', 'Credit Card'),
    tx(`${ym}-11`, 'Spotify India', 'Spotify Individual Premium', 139, 'expense', 'Subscriptions', 'Auto-Debit'),
    tx(`${ym}-12`, 'YouTube Premium', 'YouTube Premium Individual', 149, 'expense', 'Subscriptions', 'Credit Card'),
    tx(`${ym}-14`, 'BESCOM', 'BESCOM Electricity Bill', opts.electricity, 'expense', 'Utilities & Bills', 'UPI'),
    tx(`${ym}-15`, 'Apple iCloud+', 'iCloud+ 200 GB Storage Plan', 219, 'expense', 'Subscriptions', 'Credit Card'),
    tx(`${ym}-16`, 'Amazon Prime', 'Amazon Prime Monthly Membership', 299, 'expense', 'Subscriptions', 'Auto-Debit'),
    tx(`${ym}-18`, 'Cult.fit', 'Cult.fit Elite Monthly Pass', 2499, 'expense', 'Health & Fitness', 'Credit Card'),
    tx(`${ym}-20`, 'JioHotstar', 'JioHotstar Super Monthly', 299, 'expense', 'Subscriptions', 'UPI'),

    // Groceries & quick commerce
    tx(`${ym}-04`, 'Star Bazaar', 'Weekly Supermarket Groceries', opts.groceryBase, 'expense', 'Groceries', 'UPI'),
    tx(`${ym}-09`, 'Blinkit', 'Blinkit Quick Grocery Delivery', 385, 'expense', 'Groceries', 'UPI'),
    tx(`${ym}-13`, 'Zepto', 'Zepto Essentials & Snacks', 310, 'expense', 'Groceries', 'UPI'),
    tx(`${ym}-17`, 'Star Bazaar', 'Household & Fresh Produce', Math.round(opts.groceryBase * 0.88), 'expense', 'Groceries', 'Credit Card'),
    tx(`${ym}-21`, 'Blinkit', 'Blinkit Late Evening Order', 440, 'expense', 'Groceries', 'UPI'),
    tx(`${ym}-24`, 'Zepto', 'Zepto Milk, Bread & Fruits', 275, 'expense', 'Groceries', 'UPI'),
    tx(`${ym}-27`, 'Blinkit', 'Blinkit Pantry Top-Up', 520, 'expense', 'Groceries', 'UPI'),

    // Food & Dining (frequent micro-spends)
    tx(`${ym}-03`, 'Blue Tokai Coffee', 'Iced Latte & Croissant', Math.round(430 * opts.foodMultiplier), 'expense', 'Food & Dining', 'UPI'),
    tx(`${ym}-06`, 'Swiggy', 'Swiggy Dinner — Meghana Foods', Math.round(540 * opts.foodMultiplier), 'expense', 'Food & Dining', 'UPI'),
    tx(`${ym}-08`, 'Zomato', 'Zomato Lunch Bowl', Math.round(360 * opts.foodMultiplier), 'expense', 'Food & Dining', 'UPI'),
    tx(`${ym}-10`, 'Third Wave Coffee', 'Cappuccino & Cold Brew', Math.round(390 * opts.foodMultiplier), 'expense', 'Food & Dining', 'UPI'),
    tx(`${ym}-12`, 'Swiggy', 'Swiggy Late-Night Biryani', Math.round(480 * opts.foodMultiplier), 'expense', 'Food & Dining', 'UPI'),
    tx(`${ym}-15`, 'Zomato', 'Zomato Thai Curry & Rice', Math.round(570 * opts.foodMultiplier), 'expense', 'Food & Dining', 'Credit Card'),
    tx(`${ym}-18`, 'Blue Tokai Coffee', 'Pour-Over Coffee & Banana Bread', Math.round(410 * opts.foodMultiplier), 'expense', 'Food & Dining', 'UPI'),
    tx(`${ym}-20`, 'Truffles Cafe', 'Weekend Dinner with Friends', Math.round(1850 * opts.foodMultiplier), 'expense', 'Food & Dining', 'Credit Card'),
    tx(`${ym}-22`, 'Swiggy', 'Swiggy Roll & Salad Order', Math.round(340 * opts.foodMultiplier), 'expense', 'Food & Dining', 'UPI'),
    tx(`${ym}-25`, 'Zomato', 'Zomato Pizza & Garlic Bread', Math.round(590 * opts.foodMultiplier), 'expense', 'Food & Dining', 'UPI'),
    tx(`${ym}-28`, 'Swiggy', 'Swiggy South Indian Dinner', Math.round(420 * opts.foodMultiplier), 'expense', 'Food & Dining', 'UPI'),

    // Transport
    tx(`${ym}-05`, 'Uber India', 'Uber Premier — Office Commute', 380, 'expense', 'Transport', 'UPI'),
    tx(`${ym}-09`, 'Namma Metro', 'Namma Metro Smart Card Recharge', 500, 'expense', 'Transport', 'UPI'),
    tx(`${ym}-14`, 'Uber India', 'Uber Go — Koramangala Return', 460, 'expense', 'Transport', 'UPI'),
    tx(`${ym}-19`, 'Indian Oil', 'Petrol Refill — Indiranagar', 1800, 'expense', 'Transport', 'Credit Card'),
    tx(`${ym}-23`, 'Rapido', 'Rapido Auto Rides Bundle', 290, 'expense', 'Transport', 'UPI'),
    tx(`${ym}-27`, 'Uber India', 'Uber Inter-city / Evening Ride', 640, 'expense', 'Transport', 'UPI'),
  ];

  if (opts.freelance) {
    list.push(tx(`${ym}-19`, 'Studio North', 'UI Systems Advisory Invoice', opts.freelance, 'income', 'Freelance', 'Net Banking'));
  }
  if (opts.dividend) {
    list.push(tx(`${ym}-26`, 'HDFC Bank', 'Quarterly Savings Interest Credit', opts.dividend, 'income', 'Dividends & Interest', 'Net Banking'));
  }
  for (const s of opts.shoppingExtra ?? []) {
    list.push(tx(`${ym}-${String(s.day).padStart(2, '0')}`, s.merchant, s.desc, s.amt, 'expense', 'Shopping', 'Credit Card'));
  }
  for (const t of opts.travel ?? []) {
    list.push(tx(`${ym}-${String(t.day).padStart(2, '0')}`, t.merchant, t.desc, t.amt, 'expense', 'Travel', 'Credit Card'));
  }
  for (const e of opts.entertainment ?? []) {
    list.push(tx(`${ym}-${String(e.day).padStart(2, '0')}`, e.merchant, e.desc, e.amt, 'expense', 'Entertainment', 'UPI'));
  }
  for (const h of opts.health ?? []) {
    list.push(tx(`${ym}-${String(h.day).padStart(2, '0')}`, h.merchant, h.desc, h.amt, 'expense', 'Health & Fitness', 'UPI'));
  }
  return list;
}

export function createInitialTransactions(): Transaction[] {
  seq = 1;
  const all: Transaction[] = [
    ...buildMonthBaseline('2026-08', {
      salary: 142000,
      electricity: 2150,
      netflix: 499,
      act: 1099,
      groceryBase: 2600,
      foodMultiplier: 0.92,
      shoppingExtra: [
        { day: 11, merchant: 'Amazon India', desc: 'Desk Lamp & USB-C Hub', amt: 3290 },
        { day: 21, merchant: 'Myntra', desc: 'Workwear Trousers & Shirt', amt: 2850 },
      ],
      entertainment: [{ day: 15, merchant: 'PVR INOX', desc: 'Movie Tickets & Popcorn', amt: 1180 }],
      health: [{ day: 12, merchant: 'Apollo Pharmacy', desc: 'Vitamins & First Aid', amt: 840 }],
    }),
    ...buildMonthBaseline('2026-09', {
      salary: 142000,
      freelance: 18000,
      dividend: 1420,
      electricity: 2040,
      netflix: 499,
      act: 1099,
      groceryBase: 2450,
      foodMultiplier: 0.95,
      shoppingExtra: [
        { day: 16, merchant: 'Decathlon', desc: 'Running Shoes & Mat', amt: 3999 },
      ],
      entertainment: [{ day: 22, merchant: 'BookMyShow', desc: 'Stand-up Comedy Show', amt: 1598 }],
    }),
    ...buildMonthBaseline('2026-10', {
      salary: 142000,
      electricity: 2290,
      netflix: 499,
      act: 1099,
      groceryBase: 2750,
      foodMultiplier: 1.0,
      shoppingExtra: [
        { day: 14, merchant: 'Amazon India', desc: 'Festive Home Lighting & Gifts', amt: 6840 },
        { day: 23, merchant: 'Westside', desc: 'Diwali Kurta Set', amt: 4290 },
      ],
      travel: [{ day: 26, merchant: 'IndiGo', desc: 'Bengaluru to Pune Return Flight', amt: 8950 }],
      entertainment: [{ day: 19, merchant: 'Toit Brewpub', desc: 'Team Catch-Up', amt: 2350 }],
    }),
    ...buildMonthBaseline('2026-11', {
      salary: 145000,
      freelance: 14000,
      electricity: 1960,
      netflix: 499,
      act: 1249, // price creep starts
      groceryBase: 2550,
      foodMultiplier: 0.98,
      shoppingExtra: [
        { day: 13, merchant: 'Uniqlo', desc: 'Merino Knitwear & Fleece', amt: 4990 },
        { day: 24, merchant: 'Flipkart', desc: 'Electric Kettle & Filter', amt: 2190 },
      ],
      health: [{ day: 7, merchant: 'Tata 1mg', desc: 'Annual Preventive Blood Panel', amt: 2499 }],
    }),
    ...buildMonthBaseline('2026-12', {
      salary: 145000,
      dividend: 1680,
      electricity: 2180,
      netflix: 649, // price creep +₹150
      act: 1249, // price creep +₹150 vs earlier avg
      groceryBase: 2890,
      foodMultiplier: 1.12, // slight Dec dining uptick
      shoppingExtra: [
        { day: 7, merchant: 'Amazon India', desc: 'Mechanical Keyboard & Wrist Rest', amt: 7490 },
        { day: 16, merchant: 'Myntra', desc: 'Winter Jacket & Sneakers', amt: 5890 },
        { day: 22, merchant: 'Nykaa', desc: 'Skincare & Gifting Hamper', amt: 3150 },
        { day: 26, merchant: 'IKEA', desc: 'Home Storage & Table Linen', amt: 2940 },
      ],
      entertainment: [
        { day: 12, merchant: 'BookMyShow', desc: 'Live Indie Concert Passes', amt: 2998 },
        { day: 29, merchant: 'PVR INOX', desc: 'IMAX Screening', amt: 1420 },
      ],
      travel: [
        { day: 18, merchant: 'Airbnb', desc: 'Coorg Weekend Homestay', amt: 6800 },
      ],
      health: [
        { day: 11, merchant: 'Apollo Pharmacy', desc: 'Prescription & Supplements', amt: 1120 },
      ],
    }),
    // Extra December micro-spends & quick commerce for vivid leak detection
    tx('2026-12-02', 'Zepto', 'Zepto Espresso & Snacks', 265, 'expense', 'Groceries', 'UPI'),
    tx('2026-12-09', 'Swiggy', 'Swiggy Afternoon Sandwich', 315, 'expense', 'Food & Dining', 'UPI'),
    tx('2026-12-16', 'Blinkit', 'Blinkit Dessert & Soda', 290, 'expense', 'Groceries', 'UPI'),
    tx('2026-12-19', 'Third Wave Coffee', 'Matcha Latte & Cookie', 455, 'expense', 'Food & Dining', 'UPI'),
    tx('2026-12-23', 'Swiggy', 'Swiggy Wrap & Fries', 345, 'expense', 'Food & Dining', 'UPI'),
    tx('2026-12-29', 'Zepto', 'Zepto Sparkling Water & Chips', 310, 'expense', 'Groceries', 'UPI'),
    tx('2026-12-30', 'Urban Company', 'Salon & Haircut at Home', 1450, 'expense', 'Personal Care', 'UPI'),
    tx('2026-12-30', 'Crossword', 'Design & Finance Books', 980, 'expense', 'Education', 'Credit Card'),
    tx('2026-12-31', 'CRED', 'Credit Card Bill Cashback', 420, 'income', 'Refund & Cashback', 'UPI'),

    // January 2027 (current month, Jan 1 start)
    tx('2027-01-01', 'Kiteworks India', 'Monthly Salary Credit — NEFT', 145000, 'income', 'Salary', 'Net Banking'),
    tx('2027-01-01', 'Prestige Residency', 'House Rent — Indiranagar 2BHK', 28000, 'expense', 'Housing & Rent', 'Net Banking'),
    tx('2027-01-01', 'Zerodha Coin', 'Nifty 50 Index SIP — AutoPay', 15000, 'expense', 'Investments & SIP', 'Auto-Debit'),
    tx('2027-01-01', 'Blue Tokai Coffee', 'New Year Morning Coffee', 380, 'expense', 'Food & Dining', 'UPI'),
    tx('2027-01-01', 'Blinkit', 'Fresh Milk, Bread & Eggs', 340, 'expense', 'Groceries', 'UPI'),
    tx('2027-01-01', 'Swiggy', 'Swiggy New Year Lunch', 620, 'expense', 'Food & Dining', 'UPI'),
  ];

  return all.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id)));
}
