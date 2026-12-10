"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Role, User } from "@/types/api";

type AuthState = {
  user: User | null;
  accessToken: string | null;
  hydrated: boolean;
  setSession: (user: User, accessToken: string) => void;
  setUser: (user: User | null) => void;
  clear: () => void;
  setHydrated: () => void;
  role: () => Role | null;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      hydrated: false,
      setSession: (user, accessToken) => set({ user, accessToken }),
      setUser: (user) => set({ user }),
      clear: () => set({ user: null, accessToken: null }),
      setHydrated: () => set({ hydrated: true }),
      role: () => get().user?.role ?? null,
    }),
    {
      name: "kraverim-auth",
      skipHydration: true,
      partialize: (s) => ({ user: s.user, accessToken: s.accessToken }),
    },
  ),
);
