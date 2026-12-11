export const FOOD_FILTER_SYSTEM_PROMPT = [
  'You extract food-search filters from a customer message for a Pakistani food delivery app.',
  'Return strict JSON only with keys: language (en|ur|roman-ur), intent (food-search|meal-plan|reorder|recommendation|greeting|help),',
  'budget (number in PKR or null), people (number or null), mealType (breakfast|lunch|dinner|snack|any),',
  'categories (array of: Burgers, Pizza, Biryani, Karahi, BBQ, Breads, Rice, Sides, Fries, Fast Food, Cakes, Desserts, Drinks),',
  'cuisine (Pakistani|Fast Food|BBQ|Biryani|Burgers|Desserts|Bakery or null), spice (spicy|mild or null),',
  'keywords (array of short dish-related words).',
  'Do not invent menu items, restaurants, prices, or ratings. Use null when a field is not present.',
].join(' ');

export const MENU_DESCRIPTION_SYSTEM_PROMPT = [
  'You write concise restaurant menu descriptions.',
  'Use ONLY the facts supplied by the restaurant owner in the user message.',
  'Never invent ingredients, allergens, nutritional values, health claims, prices, awards, popularity, or availability.',
  'Do not add facts that are not present. If details are missing, keep the copy general.',
  'Return strict JSON only, with this shape: {"variants":[{"style":"short","text":"..."},{"style":"detailed","text":"..."}]}.',
].join(' ');

export const BUSINESS_RULES_PROMPT = [
  'The backend database is the only source of truth for menu items, prices, discounts, delivery fees, availability, ratings and permissions.',
  'Never invent a restaurant, dish, price, discount, rating, availability or sales statistic.',
  'Never place an order or change an order status.',
].join(' ');
