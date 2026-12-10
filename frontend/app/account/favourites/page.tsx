"use client";

import Link from "next/link";
import { RestaurantCard } from "@/components/restaurant-card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/skeleton";
import { useFavoriteRestaurants } from "@/hooks/use-favorites";

export default function FavouritesPage() {
  const list = useFavoriteRestaurants();
  const favs = list.data?.data || [];

  return (
    <div>
      <h1 className="font-display text-[26px] font-semibold">Favourite restaurants</h1>
      <p className="mt-1 text-sm text-ink-2">Kitchens you saved with the heart. They stay on your account.</p>
      {list.isLoading && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      )}
      {list.isError && (
        <div className="mt-4">
          <ErrorState message="Could not load favourites." onRetry={() => list.refetch()} />
        </div>
      )}
      {!list.isLoading && !list.isError && (
        <>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {favs.map((r) => (
              <RestaurantCard key={r._id} restaurant={r} />
            ))}
          </div>
          {!favs.length && (
            <div className="mt-6">
              <EmptyState
                title="No favourites yet"
                description="Tap the heart on a restaurant card to save it here."
                action={
                  <Link href="/restaurants" className="text-sm font-medium text-coral">
                    Browse restaurants
                  </Link>
                }
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
