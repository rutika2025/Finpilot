import { Category, ExpenseCategory, IncomeCategory, TransactionType } from '../types/finance';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Housing & Rent',
  'Food & Dining',
  'Groceries',
  'Transport',
  'Utilities & Bills',
  'Subscriptions',
  'Shopping',
  'Health & Fitness',
  'Entertainment',
  'Travel',
  'Investments & SIP',
  'Education',
  'Personal Care',
  'Other',
];

export const INCOME_CATEGORIES: IncomeCategory[] = [
  'Salary',
  'Freelance',
  'Dividends & Interest',
  'Refund & Cashback',
  'Other Income',
];

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  'Housing & Rent': '#0F172A',
  'Food & Dining': '#047857',
  'Groceries': '#0D9488',
  'Transport': '#334155',
  'Utilities & Bills': '#475569',
  'Subscriptions': '#D97706',
  'Shopping': '#2563EB',
  'Health & Fitness': '#16A34A',
  'Entertainment': '#7C3AED',
  'Travel': '#0284C7',
  'Investments & SIP': '#059669',
  'Education': '#4F46E5',
  'Personal Care': '#64748B',
  'Other': '#94A3B8',
};

interface CategoryRule {
  category: Category;
  type: TransactionType;
  keywords: string[];
}

const RULES: CategoryRule[] = [
  // Income
  {
    category: 'Salary',
    type: 'income',
    keywords: ['salary', 'payroll', 'stipend', 'wages', 'neft salary', 'bonus', 'appraisal'],
  },
  {
    category: 'Freelance',
    type: 'income',
    keywords: ['freelance', 'consulting', 'invoice', 'retainer', 'client payment', 'upwork', 'design fee'],
  },
  {
    category: 'Dividends & Interest',
    type: 'income',
    keywords: ['dividend', 'interest', 'fd maturity', 'savings interest', 'rbi bond', 'coupon'],
  },
  {
    category: 'Refund & Cashback',
    type: 'income',
    keywords: ['refund', 'cashback', 'reversal', 'reward', 'cred cashback', 'reimbursement'],
  },

  // Expenses — specific before broad
  {
    category: 'Groceries',
    type: 'expense',
    keywords: [
      'blinkit', 'zepto', 'instamart', 'bigbasket', 'dmart', 'd-mart', 'star bazaar',
      'reliance fresh', 'nature basket', 'grocery', 'groceries', 'vegetables', 'milk',
      'country delight', 'bb daily', 'more supermarket', 'spencer', 'licious', 'fresh',
    ],
  },
  {
    category: 'Subscriptions',
    type: 'expense',
    keywords: [
      'netflix', 'spotify', 'amazon prime', 'prime video', 'youtube premium', 'hotstar',
      'jiohotstar', 'disney', 'icloud', 'apple one', 'google one', 'chatgpt', 'notion',
      'adobe', 'sony liv', 'zee5', 'audible', 'subscription', 'membership', 'linkedin premium',
      'swiggy one', 'zomato gold', 'times prime', 'canva',
    ],
  },
  {
    category: 'Food & Dining',
    type: 'expense',
    keywords: [
      'swiggy', 'zomato', 'starbucks', 'blue tokai', 'third wave', 'cafe', 'coffee',
      'restaurant', 'dining', 'biryani', 'pizza', 'dominos', 'mcdonald', 'kfc', 'burger',
      'bakery', 'chai', 'lunch', 'dinner', 'breakfast', 'eatsure', 'behrouz', 'truffles',
      'meghana', 'barbeque', 'dosa', 'darshini', 'bakery', 'tea', 'ice cream',
    ],
  },
  {
    category: 'Housing & Rent',
    type: 'expense',
    keywords: ['rent', 'landlord', 'nobroker', 'society maintenance', 'maintenance', 'brokerage', 'pg rent', 'flat', 'housing', 'mygate', 'maid', 'cook', 'urban company cleaning'],
  },
  {
    category: 'Utilities & Bills',
    type: 'expense',
    keywords: [
      'bescom', 'electricity', 'electric bill', 'tata power', 'adani electricity', 'act fibernet',
      'jiofiber', 'airtel', 'jio postpaid', 'vi postpaid', 'broadband', 'wifi', 'internet',
      'water bill', 'gas cylinder', 'indane', 'hp gas', 'bharat gas', 'piped gas', 'mgl',
      'recharge', 'mobile bill', 'dth', 'tata play', 'fastag', 'utility',
    ],
  },
  {
    category: 'Investments & SIP',
    type: 'expense',
    keywords: [
      'zerodha', 'coin sip', 'groww', 'kuvera', 'kite', 'mutual fund', 'sip', 'ppf', 'nps',
      'elss', 'nifty', 'index fund', 'etf', 'smallcase', 'upstox', 'angel one', 'investment',
      'gold bond', 'sgb', 'rd deposit', 'fixed deposit', 'fd',
    ],
  },
  {
    category: 'Transport',
    type: 'expense',
    keywords: [
      'uber', 'ola', 'rapido', 'namma yatri', 'blusmart', 'metro', 'namma metro', 'dmrc',
      'auto', 'cab', 'taxi', 'petrol', 'diesel', 'fuel', 'indian oil', 'hpcl', 'bpcl',
      'shell', 'parking', 'toll', 'bmtc', 'bus', 'commute',
    ],
  },
  {
    category: 'Travel',
    type: 'expense',
    keywords: [
      'indigo', 'air india', 'vistara', 'akasa', 'flight', 'irctc', 'train', 'makemytrip',
      'goibibo', 'cleartrip', 'airbnb', 'hotel', 'oyo', 'taj', 'marriott', 'redbus',
      'booking.com', 'agoda', 'resort', 'trip', 'vacation', 'visa',
    ],
  },
  {
    category: 'Health & Fitness',
    type: 'expense',
    keywords: [
      'cult.fit', 'cultfit', 'gym', 'pharmacy', 'apollo', '1mg', 'tata 1mg', 'pharmeasy',
      'medplus', 'netmeds', 'hospital', 'doctor', 'clinic', 'dental', 'dentist', 'lab test',
      'healthians', 'medicine', 'yoga', 'fitness', 'health insurance', 'practo', 'opticals',
      'lenskart',
    ],
  },
  {
    category: 'Shopping',
    type: 'expense',
    keywords: [
      'amazon', 'flipkart', 'myntra', 'ajio', 'zara', 'h&m', 'uniqlo', 'westside', 'nykaa',
      'decathlon', 'croma', 'reliance digital', 'vijay sales', 'apple store', 'ikea', 'pepperfry',
      'meesho', 'tata cliq', 'zudio', 'shoes', 'clothes', 'clothing', 'electronics', 'shop',
      'mall', 'lifestyle', 'pantaloons',
    ],
  },
  {
    category: 'Entertainment',
    type: 'expense',
    keywords: [
      'bookmyshow', 'pvr', 'inox', 'movie', 'cinema', 'concert', 'comedy', 'bowling',
      'gaming', 'steam', 'playstation', 'pub', 'brewery', 'toit', 'club', 'event', 'ticket',
      'museum', 'ipl', 'show',
    ],
  },
  {
    category: 'Education',
    type: 'expense',
    keywords: [
      'udemy', 'coursera', 'book', 'books', 'kindle', 'crossword', 'blossom', 'course',
      'tuition', 'exam', 'certification', 'workshop', 'cohort', 'skillshare', 'masterclass',
    ],
  },
  {
    category: 'Personal Care',
    type: 'expense',
    keywords: [
      'salon', 'haircut', 'spa', 'urban company', 'barber', 'skincare', 'grooming', 'laundry',
      'dry clean', 'looks salon', 'naturals',
    ],
  },
];

export interface CategorizationResult {
  category: Category;
  matchedKeyword: string | null;
  confidence: 'high' | 'medium' | 'fallback';
}

export function autoCategorize(
  text: string,
  type: TransactionType
): CategorizationResult {
  const normalized = text.trim().toLowerCase();
  if (!normalized) {
    return {
      category: type === 'income' ? 'Other Income' : 'Other',
      matchedKeyword: null,
      confidence: 'fallback',
    };
  }

  for (const rule of RULES) {
    if (rule.type !== type) continue;
    for (const kw of rule.keywords) {
      if (normalized.includes(kw)) {
        return {
          category: rule.category,
          matchedKeyword: kw,
          confidence: kw.length >= 5 ? 'high' : 'medium',
        };
      }
    }
  }

  return {
    category: type === 'income' ? 'Other Income' : 'Other',
    matchedKeyword: null,
    confidence: 'fallback',
  };
}

export function extractMerchantName(description: string): string {
  const cleaned = description
    .replace(/^(upi|pos|imps|neft|ach|ecs|billpay)[\s/\-:]*/i, '')
    .replace(/\s*[-–—|]\s*(order|bill|payment|autopay|renewal|monthly).*$/i, '')
    .trim();
  if (!cleaned) return description.trim() || 'Merchant';
  const words = cleaned.split(/\s+/).slice(0, 3);
  return words.join(' ');
}
