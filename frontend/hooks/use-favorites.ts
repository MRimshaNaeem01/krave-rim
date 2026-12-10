"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { getData, getErrorMessage, mutateData } from "@/services/api";
import { useAuthStore } from "@/store/auth-store";
import type { Restaurant } from "@/types/api";

export function useFavoriteIds() {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.accessToken);
  const enabled = !!token && user?.role === "CUSTOMER";
  return useQuery({
    queryKey: ["favorite-ids"],
    enabled,
    queryFn: async () => {
      const res = await getData<string[]>("/favorites/ids");
      return res.data || [];
    },
  });
}

export function useFavoriteRestaurants() {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.accessToken);
  return useQuery({
    queryKey: ["favorites"],
    enabled: !!token && user?.role === "CUSTOMER",
    queryFn: () => getData<Restaurant[]>("/favorites"),
  });
}

export function useToggleFavorite() {
  const qc = useQueryClient();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.accessToken);

  return useMutation({
    mutationFn: async (restaurantId: string) => {
      if (!token || user?.role !== "CUSTOMER") {
        router.push("/login?next=/account/favourites");
        throw new Error("login");
      }
      return mutateData<{ favorited: boolean; restaurantId: string }>("post", `/favorites/${restaurantId}/toggle`);
    },
    onMutate: async (restaurantId) => {
      await qc.cancelQueries({ queryKey: ["favorite-ids"] });
      const prev = qc.getQueryData<string[]>(["favorite-ids"]) || [];
      const next = prev.includes(restaurantId) ? prev.filter((id) => id !== restaurantId) : [...prev, restaurantId];
      qc.setQueryData(["favorite-ids"], next);
      return { prev };
    },
    onError: (err, _id, ctx) => {
      if (ctx?.prev) qc.setQueryData(["favorite-ids"], ctx.prev);
      if ((err as Error).message === "login") {
        toast.error("Login to save restaurants");
        return;
      }
      toast.error(getErrorMessage(err));
    },
    onSuccess: (res) => {
      toast.success(res.data.favorited ? "Saved to favourites" : "Removed from favourites");
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["favorite-ids"] });
      qc.invalidateQueries({ queryKey: ["favorites"] });
    },
  });
}
