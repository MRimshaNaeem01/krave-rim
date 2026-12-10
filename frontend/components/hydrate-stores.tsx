"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/store/auth-store";
import { useCartStore } from "@/store/cart-store";

export function HydrateStores() {
  const setHydrated = useAuthStore((s) => s.setHydrated);
  useEffect(() => {
    Promise.all([
      useAuthStore.persist.rehydrate(),
      useCartStore.persist.rehydrate(),
    ]).then(() => setHydrated());
  }, [setHydrated]);
  return null;
}
