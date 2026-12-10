"use client";

import Image from "next/image";
import Link from "next/link";
import { Clock, Heart, Star } from "lucide-react";
import type { Restaurant } from "@/types/api";
import { coverFor } from "@/constants/brand";
import { formatPkr } from "@/lib/utils";
import { useFavoriteIds, useToggleFavorite } from "@/hooks/use-favorites";
import { cn } from "@/lib/utils";

export function RestaurantCard({ restaurant }: { restaurant: Restaurant }) {
  const cover = coverFor(restaurant.cuisineTypes, restaurant.coverImage);
  const ids = useFavoriteIds();
  const toggle = useToggleFavorite();
  const fav = (ids.data || []).includes(restaurant._id);
  const closed = !restaurant.isOpen || restaurant.isTemporarilyPaused;

  return (
    <article className="group overflow-hidden rounded-[22px] bg-surface shadow-[0_10px_30px_rgba(42,24,44,0.08)] ring-1 ring-black/5 transition duration-200 motion-safe:hover:-translate-y-1">
      <Link href={`/restaurants/${restaurant.slug}`} className="relative block aspect-[16/10]">
        <Image src={cover} alt={restaurant.name} fill className="object-cover transition duration-300 group-hover:scale-105" sizes="(max-width:768px) 100vw, 33vw" />
        <div className="absolute inset-0 bg-gradient-to-t from-night/70 via-transparent to-black/10" />
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggle.mutate(restaurant._id);
          }}
          className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/95"
          aria-label={fav ? "Remove favourite" : "Save restaurant"}
        >
          <Heart className={cn("h-4 w-4", fav ? "fill-coral text-coral" : "text-night")} />
        </button>
        <span
          className={cn(
            "absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold",
            closed ? "bg-white text-danger" : "bg-ok text-white",
          )}
        >
          {closed ? "Closed" : "Open"}
        </span>
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[12px] font-bold tabular text-night">
          <Star className="h-3.5 w-3.5 fill-warn text-warn" />
          {restaurant.averageRating?.toFixed(1) || "New"}
        </span>
        <span className="absolute bottom-3 right-3 rounded-full bg-night/80 px-2 py-1 text-[11px] font-medium text-white">
          {restaurant.estimatedPreparationTime} min
        </span>
      </Link>
      <div className="p-3.5">
        <Link href={`/restaurants/${restaurant.slug}`} className="font-display text-[18px] font-semibold leading-snug">
          {restaurant.name}
        </Link>
        <p className="mt-1 line-clamp-1 text-[12px] text-ink-2">{restaurant.cuisineTypes.join(" · ") || "Local kitchen"}</p>
        <p className="mt-2 inline-flex items-center gap-1 text-[12px] text-ink-2">
          <Clock className="h-3.5 w-3.5" />
          Min {formatPkr(restaurant.minimumOrderAmount)}
        </p>
      </div>
    </article>
  );
}
