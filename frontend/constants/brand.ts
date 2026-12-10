export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "KraveRim";
export const CITY = "Bahawalnagar";

export const CATEGORIES: { name: string; query: string; image: string }[] = [
  { name: "Burgers", query: "Burgers", image: "https://images.unsplash.com/photo-1568901345627-9de830628fc4?w=400&q=80" },
  { name: "Pizza", query: "Fast Food", image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400&q=80" },
  { name: "Biryani", query: "Biryani", image: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=400&q=80" },
  { name: "Pakistani", query: "Pakistani", image: "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=400&q=80" },
  { name: "Chinese", query: "Fast Food", image: "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=400&q=80" },
  { name: "Shawarma", query: "Fast Food", image: "https://images.unsplash.com/photo-1529006557810-274b9ee8081f?w=400&q=80" },
  { name: "BBQ", query: "BBQ", image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=80" },
  { name: "Desserts", query: "Desserts", image: "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&q=80" },
  { name: "Shakes", query: "Desserts", image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=400&q=80" },
  { name: "Fast food", query: "Fast Food", image: "https://images.unsplash.com/photo-1561758033-d89a9ad46330?w=400&q=80" },
  { name: "Paratha", query: "Pakistani", image: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&q=80" },
  { name: "Snacks", query: "Bakery", image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80" },
];

export const CUISINES = [
  "Pakistani",
  "BBQ",
  "Biryani",
  "Fast Food",
  "Burgers",
  "Desserts",
  "Bakery",
] as const;

export const COVER_FALLBACKS: Record<string, string> = {
  Pakistani: "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=1200&q=80",
  BBQ: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200&q=80",
  Biryani: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=1200&q=80",
  "Fast Food": "https://images.unsplash.com/photo-1561758033-d89a9ad46330?w=1200&q=80",
  Burgers: "https://images.unsplash.com/photo-1568901345627-9de830628fc4?w=1200&q=80",
  Desserts: "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=1200&q=80",
  Bakery: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200&q=80",
  default: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&q=80",
};

export const FOOD_FALLBACK =
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80";

export function coverFor(cuisines?: string[], cover?: string | null) {
  if (cover) return cover;
  const key = cuisines?.find((c) => COVER_FALLBACKS[c]);
  return COVER_FALLBACKS[key || "default"];
}

export const ORDER_STEPS: { key: string; label: string }[] = [
  { key: "PENDING", label: "Order placed" },
  { key: "CONFIRMED", label: "Restaurant confirmed" },
  { key: "PREPARING", label: "Preparing" },
  { key: "READY_FOR_PICKUP", label: "Ready for pickup" },
  { key: "OUT_FOR_DELIVERY", label: "Out for delivery" },
  { key: "DELIVERED", label: "Delivered" },
];

export const DASHBOARD_HOME: Record<string, string> = {
  CUSTOMER: "/account",
  RESTAURANT: "/restaurant",
  RIDER: "/rider",
  ADMIN: "/admin",
};
