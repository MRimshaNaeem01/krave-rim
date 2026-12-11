export type AiLanguage = 'en' | 'ur' | 'roman-ur';

export type AiMealType = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'any';

export type AiIntent =
  | 'food-search'
  | 'meal-plan'
  | 'reorder'
  | 'recommendation'
  | 'greeting'
  | 'help';

export interface AiQuery {
  original: string;
  normalized: string;
  language: AiLanguage;
  intent: AiIntent;
  budget?: number;
  people?: number;
  mealType: AiMealType;
  categories: string[];
  cuisine?: string;
  spice?: 'spicy' | 'mild';
  keywords: string[];
  affordable: boolean;
  wantsDifferent: boolean;
}

export interface AiFoodItem {
  menuItemId: string;
  name: string;
  description: string;
  price: number;
  image: string | null;
  categoryName: string;
  restaurantId: string;
  restaurantName: string;
  restaurantSlug: string;
  restaurantMinimumOrder: number;
  restaurantPreparationTime: number;
  cuisineTypes: string[];
  averageRating: number;
  totalReviews: number;
  isAvailable: boolean;
  restaurantIsOpen: boolean;
  reason?: string;
  orderCount?: number;
}

export interface AiRecommendationResult {
  items: AiFoodItem[];
  personalized: boolean;
  message: string;
}

export interface AiSearchResult {
  items: AiFoodItem[];
  totalCandidates: number;
  appliedFilters: {
    budget?: number;
    categories: string[];
    cuisine?: string;
    spice?: string;
    mealType: AiMealType;
    keywords: string[];
  };
  message: string;
}

export interface AiMealPlanItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  image: string | null;
  lineTotal: number;
}

export interface AiMealPlan {
  restaurantId: string;
  restaurantName: string;
  restaurantSlug: string;
  restaurantMinimumOrder: number;
  restaurantPreparationTime: number;
  averageRating: number;
  items: AiMealPlanItem[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  remainingBudget: number;
  people: number;
  peopleCovered: number;
  mealType: AiMealType;
  feasible: boolean;
  couponCode: string | null;
  notes: string[];
}

export interface AiMealPlannerResult {
  plans: AiMealPlan[];
  alternatives: AiMealPlan[];
  message: string;
  language: AiLanguage;
  requirements: {
    budget: number;
    people: number;
    mealType: AiMealType;
    preference?: string;
    cuisine?: string;
  };
}

export interface AiChatResult {
  reply: string;
  language: AiLanguage;
  intent: AiQuery['intent'];
  query: AiQuery;
  items: AiFoodItem[];
  mealPlan?: AiMealPlannerResult;
  reorder?: AiReorderPreview;
  suggestions: string[];
  usedProvider: boolean;
}

export interface AiReorderItem {
  menuItemId: string;
  name: string;
  previousPrice: number;
  currentPrice: number | null;
  priceChanged: boolean;
  quantity: number;
  image: string | null;
  isAvailable: boolean;
  isOnMenu: boolean;
}

export interface AiReorderPreview {
  orderId: string;
  orderNumber: string;
  orderedAt: string;
  orderStatus: string;
  restaurantId: string;
  restaurantName: string;
  restaurantSlug: string;
  restaurantMinimumOrder: number;
  restaurantOpen: boolean;
  restaurantApproved: boolean;
  items: AiReorderItem[];
  unavailableItems: AiReorderItem[];
  availableSubtotal: number;
  deliveryFee: number;
  estimatedTotal: number;
  canReorder: boolean;
  message: string;
}

export interface AiReorderHistory {
  orders: AiReorderPreview[];
  message: string;
}

export interface AiMenuDescriptionVariant {
  style: 'short' | 'detailed';
  text: string;
}

export interface AiMenuDescriptionResult {
  menuItemId: string;
  itemName: string;
  language: AiLanguage;
  variants: AiMenuDescriptionVariant[];
  usedProvider: boolean;
  disclaimer: string;
}

export interface AiProviderReply {
  text: string;
  usedProvider: boolean;
  provider: string;
  model: string;
}
