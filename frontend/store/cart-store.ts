"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartLine = {
  menuItemId: string;
  name: string;
  price: number;
  image: string | null;
  quantity: number;
};

type CartState = {
  restaurantId: string | null;
  restaurantName: string | null;
  restaurantSlug: string | null;
  minimumOrderAmount: number;
  items: CartLine[];
  addItem: (
    restaurant: { id: string; name: string; slug: string; minimumOrderAmount: number },
    item: Omit<CartLine, "quantity">,
    quantity?: number,
  ) => "ok" | "replace-needed";
  replaceAndAdd: (
    restaurant: { id: string; name: string; slug: string; minimumOrderAmount: number },
    item: Omit<CartLine, "quantity">,
    quantity?: number,
  ) => void;
  setQty: (menuItemId: string, quantity: number) => void;
  remove: (menuItemId: string) => void;
  clear: () => void;
  subtotal: () => number;
  count: () => number;
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      restaurantId: null,
      restaurantName: null,
      restaurantSlug: null,
      minimumOrderAmount: 0,
      items: [],
      addItem: (restaurant, item, quantity = 1) => {
        const state = get();
        if (state.restaurantId && state.restaurantId !== restaurant.id && state.items.length) {
          return "replace-needed";
        }
        const existing = state.items.find((i) => i.menuItemId === item.menuItemId);
        const items = existing
          ? state.items.map((i) =>
              i.menuItemId === item.menuItemId ? { ...i, quantity: i.quantity + quantity } : i,
            )
          : [...state.items, { ...item, quantity }];
        set({
          restaurantId: restaurant.id,
          restaurantName: restaurant.name,
          restaurantSlug: restaurant.slug,
          minimumOrderAmount: restaurant.minimumOrderAmount,
          items,
        });
        return "ok";
      },
      replaceAndAdd: (restaurant, item, quantity = 1) => {
        set({
          restaurantId: restaurant.id,
          restaurantName: restaurant.name,
          restaurantSlug: restaurant.slug,
          minimumOrderAmount: restaurant.minimumOrderAmount,
          items: [{ ...item, quantity }],
        });
      },
      setQty: (menuItemId, quantity) => {
        if (quantity <= 0) {
          get().remove(menuItemId);
          return;
        }
        set({ items: get().items.map((i) => (i.menuItemId === menuItemId ? { ...i, quantity } : i)) });
      },
      remove: (menuItemId) => {
        const items = get().items.filter((i) => i.menuItemId !== menuItemId);
        set(items.length ? { items } : { items: [], restaurantId: null, restaurantName: null, restaurantSlug: null });
      },
      clear: () =>
        set({ items: [], restaurantId: null, restaurantName: null, restaurantSlug: null, minimumOrderAmount: 0 }),
      subtotal: () => get().items.reduce((sum, i) => sum + i.price * i.quantity, 0),
      count: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
    }),
    { name: "kraverim-cart", skipHydration: true },
  ),
);
