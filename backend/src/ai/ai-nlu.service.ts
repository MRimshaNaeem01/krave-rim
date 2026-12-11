import { Injectable } from '@nestjs/common';
import type { AiLanguage, AiMealType, AiQuery } from './interfaces/ai.interfaces';

const URDU_DIGITS: Record<string, string> = {
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
};

const WORD_NUMBERS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  ek: 1,
  do: 2,
  teen: 3,
  char: 4,
  chaar: 4,
  panch: 5,
  paanch: 5,
  chhe: 6,
  che: 6,
  saat: 7,
  aath: 8,
  nau: 9,
  das: 10,
  'ایک': 1,
  'دو': 2,
  'تین': 3,
  'چار': 4,
  'پانچ': 5,
  'چھ': 6,
  'سات': 7,
  'آٹھ': 8,
  'نو': 9,
  'دس': 10,
};

const CATEGORY_KEYWORDS: { category: string; words: string[] }[] = [
  { category: 'Burgers', words: ['burger', 'burgers', 'برگر'] },
  { category: 'Pizza', words: ['pizza', 'pizzas', 'پیزا'] },
  { category: 'Biryani', words: ['biryani', 'biriyani', 'بریانی'] },
  { category: 'Karahi', words: ['karahi', 'karhai', 'kadai', 'کڑاہی'] },
  {
    category: 'BBQ',
    words: ['bbq', 'barbeque', 'barbecue', 'grill', 'grilled', 'tikka', 'kabab', 'kebab', 'seekh', 'boti', 'باربیکیو', 'تکہ', 'کباب'],
  },
  { category: 'Breads', words: ['naan', 'roti', 'paratha', 'نان', 'روٹی', 'پراٹھا'] },
  { category: 'Rice', words: ['pulao', 'rice', 'چاول', 'پلاؤ'] },
  { category: 'Sides', words: ['raita', 'salad', 'رائتہ', 'سلاد'] },
  { category: 'Fries', words: ['fries', 'chips', 'فرائز'] },
  { category: 'Fast Food', words: ['wrap', 'roll', 'broast', 'shawarma', 'رول', 'شوارما'] },
  { category: 'Cakes', words: ['cake', 'cakes', 'brownie', 'کیک', 'براؤنی'] },
  { category: 'Desserts', words: ['dessert', 'desserts', 'sweet', 'sweets', 'kheer', 'halwa', 'mithai', 'مٹھائی', 'کھیر', 'حلوہ'] },
  { category: 'Drinks', words: ['drink', 'drinks', 'shake', 'coffee', 'lemonade', 'juice', 'lassi', 'شیک', 'کافی', 'جوس', 'لسی'] },
];

const ROMAN_URDU_HINTS = [
  'mujhe', 'mujhay', 'mujko', 'chahiye', 'chahye', 'chahiya', 'khana', 'khane', 'khana', 'karna', 'karo',
  'koi', 'koee', 'acha', 'achha', 'sasta', 'sasti', 'saste', 'rupay', 'rupaye', 'rupee', 'rupees', 'tak',
  'mein', 'main', 'ke', 'ka', 'ki', 'liye', 'log', 'afrad', 'bande', 'bandon', 'family', 'sab', 'kuch',
  'alag', 'naya', 'nayi', 'mazedar', 'bhookh', 'bhook', 'dobara', 'pichla', 'pichhla', 'wala', 'wali',
  'dikhao', 'dikha', 'batao', 'bata', 'bataye', 'suggest', 'karo', 'raat', 'din', 'nashta', 'dupehar',
  'khane', 'peene', 'peena', 'order', 'hai', 'ha', 'ho', 'kaun', 'kya', 'kaise', 'bhai', 'yaar',
];

const URDU_HINTS = ['مجھے', 'چاہیے', 'کھانا', 'کھانے', 'دکھاؤ', 'بتاؤ', 'سستا', 'روپے', 'ٹک', 'میں', 'کے', 'لیے', 'لوگ', 'افراد', 'کچھ', 'الگ', 'نیا', 'مزیدار', 'بھوک', 'دوبارہ', 'پچھلا', 'والا', 'والی', 'رات', 'ناشتہ', 'دوپہر'];

const ENGLISH_HINTS = ['find', 'show', 'suggest', 'recommend', 'want', 'need', 'something', 'under', 'below', 'affordable', 'spicy', 'chicken', 'food', 'meal', 'budget', 'dinner', 'lunch'];

const STOPWORDS = new Set([
  'a', 'an', 'the', 'me', 'my', 'i', 'want', 'need', 'find', 'show', 'suggest', 'recommend', 'something',
  'some', 'food', 'meal', 'meals', 'eat', 'eating', 'for', 'under', 'below', 'upto', 'up', 'to', 'with',
  'in', 'of', 'and', 'or', 'please', 'available', 'today', 'now', 'good', 'best', 'nice', 'great', 'what',
  'should', 'can', 'you', 'give', 'get', 'near', 'nearby', 'from', 'rs', 'pkr', 'rupees', 'rupee', 'tak',
  'mein', 'main', 'mujhe', 'mujhay', 'mujko', 'chahiye', 'chahye', 'khana', 'khane', 'karna', 'karo', 'koi',
  'koee', 'acha', 'achha', 'sasta', 'sasti', 'saste', 'rupay', 'rupaye', 'ke', 'ka', 'ki', 'liye', 'log',
  'afrad', 'bande', 'bandon', 'family', 'sab', 'kuch', 'alag', 'naya', 'nayi', 'mazedar', 'bhookh', 'bhook',
  'dobara', 'pichla', 'pichhla', 'wala', 'wali', 'dikhao', 'dikha', 'batao', 'bata', 'bataye', 'raat', 'din',
  'nashta', 'dupehar', 'peene', 'peena', 'order', 'hai', 'ha', 'ho', 'kaun', 'kya', 'kaise', 'bhai', 'yaar',
  'budget', 'people', 'person', 'persons', 'spicy', 'mild', 'dinner', 'lunch', 'breakfast', 'snack', 'any',
  'for', 'two', 'three', 'four', 'five', 'six', 'do', 'teen', 'char', 'chaar', 'panch', 'paanch', 'ek',
  'مجھے', 'چاہیے', 'کھانا', 'کھانے', 'دکھاؤ', 'بتاؤ', 'سستا', 'روپے', 'ٹک', 'میں', 'کے', 'لیے', 'لوگ',
  'افراد', 'کچھ', 'الگ', 'نیا', 'مزیدار', 'بھوک', 'دوبارہ', 'پچھلا', 'والا', 'والی', 'رات', 'ناشتہ', 'دوپہر',
]);

@Injectable()
export class AiNluService {
  normalize(input: string): string {
    return input
      .toLowerCase()
      .replace(/[۰-۹]/g, (d) => URDU_DIGITS[d] || d)
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[’']/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  detectLanguage(normalized: string): AiLanguage {
    if (/[\u0600-\u06FF]/.test(normalized)) return 'ur';
    const words = normalized.split(/[^a-z0-9]+/).filter(Boolean);
    const romanScore = words.filter((w) => ROMAN_URDU_HINTS.includes(w)).length;
    const urduScore = URDU_HINTS.filter((w) => normalized.includes(w)).length;
    const englishScore = words.filter((w) => ENGLISH_HINTS.includes(w)).length;
    if (romanScore >= 2) return 'roman-ur';
    if (romanScore >= 1 && romanScore >= englishScore) return 'roman-ur';
    if (urduScore > 0 && romanScore > 0) return 'roman-ur';
    return 'en';
  }

  extractBudget(normalized: string): number | undefined {
    const clean = normalized.replace(/(\d),(?=\d)/g, '$1');
    const candidates: number[] = [];

    const patterns = [
      /(?:\brs\.?|\bpkr|₨|\brupees?|\brupay(?:e)?\b|روپے|\bbudget\b|\bunder\b|\bbelow\b|\bupto\b|\bup to\b|\btak\b|تک|میں)\s*(?:of\s*)?([0-9]+(?:\.[0-9]+)?)\s*(k|hazar|thousand|ہزار)?/g,
      /([0-9]+(?:\.[0-9]+)?)\s*(k|hazar|thousand|ہزار)\b/g,
      /([0-9]+(?:\.[0-9]+)?)\s*(?:\brs\.?|\bpkr|\brupees?|\brupay(?:e)?\b|روپے|\btak\b|تک)(?![a-z0-9])/g,
    ];

    for (const pattern of patterns) {
      let match: RegExpExecArray | null;
      while ((match = pattern.exec(clean)) !== null) {
        let value = Number(match[1]);
        if (!Number.isFinite(value)) continue;
        const multiplier = match[2];
        if (multiplier) value *= 1000;
        if (value >= 30 && value <= 100000) candidates.push(Math.round(value));
      }
    }

    return candidates.length ? Math.min(...candidates) : undefined;
  }

  extractPeople(normalized: string): number | undefined {
    const wordPattern = Object.keys(WORD_NUMBERS).join('|');
    const patterns = [
      new RegExp(`\\bfor\\s+(${wordPattern}|[0-9]+)\\b`, 'i'),
      new RegExp(`\\b([0-9]+|${wordPattern})\\s*(?:people|persons?|log|afrad|bande|bandon|افراد|لوگ|اشخاص)\\b`, 'i'),
      /([0-9]+)\s*(?:ke liye|logo ke liye|afrad ke liye)/i,
    ];
    for (const pattern of patterns) {
      const match = normalized.match(pattern);
      if (!match) continue;
      const raw = match[1];
      const value = /^\d+$/.test(raw) ? Number(raw) : WORD_NUMBERS[raw];
      if (value && value >= 1 && value <= 20) return value;
    }
    if (/\bfamily\b|family ke|فیملی|خاندان/.test(normalized)) return 4;
    if (/\bcouple\b|دو افراد/.test(normalized)) return 2;
    return undefined;
  }

  extractMealType(normalized: string): AiMealType {
    if (/breakfast|nashta|ناشتہ|صبح/.test(normalized)) return 'breakfast';
    if (/lunch|luncheon|do\s*pahar|dupehar|دوپہر/.test(normalized)) return 'lunch';
    if (/dinner|supper|raat\s*ka|رات\s*کا|رات\b/.test(normalized)) return 'dinner';
    if (/snack|evening|shaam|sham|شام/.test(normalized)) return 'snack';
    return 'any';
  }

  extractCategories(normalized: string): string[] {
    const found: string[] = [];
    for (const entry of CATEGORY_KEYWORDS) {
      if (entry.words.some((word) => this.containsWord(normalized, word))) found.push(entry.category);
    }
    return [...new Set(found)];
  }

  extractCuisine(normalized: string): string | undefined {
    if (/pakistani|پاکستانی/.test(normalized)) return 'Pakistani';
    if (/fast\s*food|فاسٹ فوڈ/.test(normalized)) return 'Fast Food';
    if (/bbq|barbeque|barbecue|باربیکیو/.test(normalized)) return 'BBQ';
    if (/biryani|بریانی/.test(normalized)) return 'Biryani';
    if (/bakery|بیکری/.test(normalized)) return 'Bakery';
    if (/dessert|sweet|مٹھائی/.test(normalized)) return 'Desserts';
    if (/burger|برگر/.test(normalized)) return 'Burgers';
    return undefined;
  }

  extractKeywords(normalized: string): string[] {
    const words = normalized.split(/[^a-z0-9\u0600-\u06FF]+/).filter(Boolean);
    return [...new Set(words.filter((word) => word.length >= 3 && !STOPWORDS.has(word) && !/^\d+$/.test(word)))].slice(0, 8);
  }

  detectIntent(normalized: string, budget?: number, people?: number): AiQuery['intent'] {
    if (/\breorder\b|order again|dobara|pichla|pichhla|previous order|last order|phir se order|دوبارہ|پچھلا/.test(normalized)) {
      return 'reorder';
    }
    const familyMeal = /\bmeal plan\b|budget meal|family meal|for\s+(two|three|four|five|six|\d+)|for\s+family|دونوں|تین|چار افراد|فیملی/.test(normalized);
    if ((budget !== undefined && people !== undefined) || (budget !== undefined && familyMeal) || /meal plan|budget meal|family meal/.test(normalized)) {
      return 'meal-plan';
    }
    if (/suggest|recommend|what should i eat|kya khaun|kya khaun|aaj kya|something different|kuch alag|kuch naya|surprise|بھوک|laga|lagi/.test(normalized)) {
      return 'recommendation';
    }
    if (/^(hi|hello|hey|salam|salaam|assalam|assalamualaikum|السلام علیکم|سلام)\b/.test(normalized)) {
      return 'greeting';
    }
    if (/^help\b|how does|how do you|what can you|madad|مدد/.test(normalized)) {
      return 'help';
    }
    return 'food-search';
  }

  parse(input: string): AiQuery {
    const original = String(input || '').trim();
    const normalized = this.normalize(original);
    const language = this.detectLanguage(normalized);
    const budget = this.extractBudget(normalized);
    const people = this.extractPeople(normalized);
    const mealType = this.extractMealType(normalized);
    const categories = this.extractCategories(normalized);
    const cuisine = this.extractCuisine(normalized);
    const spice = /spicy|tikha|teekha|tez|masaledar|hot\b|مرچ|تیز|مسالیدار/.test(normalized) ? 'spicy' : /mild|kam mirch|ہلکا/.test(normalized) ? 'mild' : undefined;
    const affordable = /affordable|cheap|budget|sasta|sasti|سستا|کم قیمت/.test(normalized);
    const wantsDifferent = /something different|something new|kuch alag|kuch naya|surprise|کچھ الگ|کچھ نیا/.test(normalized);
    return {
      original,
      normalized,
      language,
      intent: this.detectIntent(normalized, budget, people),
      budget,
      people,
      mealType,
      categories,
      cuisine,
      spice,
      keywords: this.extractKeywords(normalized),
      affordable,
      wantsDifferent,
    };
  }

  /** Validate and merge optional provider-extracted filters without letting the model invent data. */
  mergeProviderFilters(base: AiQuery, raw: unknown): AiQuery {
    if (!raw || typeof raw !== 'object') return base;
    const value = raw as Record<string, unknown>;
    const merged: AiQuery = { ...base };

    const budget = Number(value.budget);
    if (Number.isFinite(budget) && budget >= 30 && budget <= 100000) merged.budget = Math.round(budget);
    const people = Number(value.people);
    if (Number.isFinite(people) && people >= 1 && people <= 20) merged.people = Math.floor(people);

    if (['en', 'ur', 'roman-ur'].includes(String(value.language))) merged.language = value.language as AiLanguage;
    if (['breakfast', 'lunch', 'dinner', 'snack', 'any'].includes(String(value.mealType))) merged.mealType = value.mealType as AiMealType;
    if (['food-search', 'meal-plan', 'reorder', 'recommendation', 'greeting', 'help'].includes(String(value.intent))) {
      merged.intent = value.intent as AiQuery['intent'];
    }
    if (Array.isArray(value.categories)) {
      const allowed = new Set(CATEGORY_KEYWORDS.map((c) => c.category));
      const categories = value.categories
        .map((c) => String(c))
        .filter((c) => allowed.has(c))
        .slice(0, 5);
      if (categories.length) merged.categories = categories;
    }
    if (typeof value.cuisine === 'string' && ['Pakistani', 'Fast Food', 'BBQ', 'Biryani', 'Burgers', 'Desserts', 'Bakery'].includes(value.cuisine)) {
      merged.cuisine = value.cuisine;
    }
    if (value.spice === 'spicy' || value.spice === 'mild') merged.spice = value.spice;
    if (Array.isArray(value.keywords)) {
      const keywords = value.keywords
        .map((k) => String(k).toLowerCase().trim())
        .filter((k) => k.length >= 3 && k.length <= 30 && !STOPWORDS.has(k) && !/^\d+$/.test(k))
        .slice(0, 8);
      if (keywords.length) merged.keywords = [...new Set([...merged.keywords, ...keywords])].slice(0, 10);
    }
    return merged;
  }

  private containsWord(haystack: string, word: string): boolean {
    if (/[\u0600-\u06FF]/.test(word)) return haystack.includes(word);
    return new RegExp(`(^|[^a-z0-9])${this.escapeRegex(word)}([^a-z0-9]|$)`, 'i').test(haystack);
  }

  private escapeRegex(value: string) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
