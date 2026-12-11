"use client";

import Image from "next/image";
import Link from "next/link";
import { Clock, Star } from "lucide-react";
import { AddToCartButton } from "@/components/ai/add-to-cart-button";
import { Badge } from "@/components/ui/badge";
import { FOOD_FALLBACK } from "@/constants/brand";
import { formatPkr } from "@/lib/utils";
import type { AiFoodItem } from "@/types/api";

/** A single live-menu dish returned by any AI feature. */
export function AiFoodCard({ item }: { item: AiFoodItem }) {
  const available = item.isAvailable && item.restaurantIsOpen;
  return (
    <article className="flex flex-col overflow-hidden rounded-[18px] border border-line bg-surface shadow-[var(--shadow)]">
      <Link
        href={`/restaurants/${item.restaurantSlug}/item/${item.menuItemId}`}
        className="relative block aspect-[16/10] bg-peach"
      >
        <Image
          src={item.image || FOOD_FALLBACK}
          alt={item.name}
          fill
          className="object-cover"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
        <span className="absolute left-2.5 top-2.5">
          <Badge tone={available ? "open" : "closed"}>{available ? "Available" : "Unavailable"}</Badge>
        </span>
        {item.averageRating > 0 && (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-1 text-[11px] font-bold tabular text-night">
            <Star className="h-3 w-3 fill-warn text-warn" />
            {item.averageRating.toFixed(1)}
            {item.totalReviews > 0 && <span className="font-medium text-ink-3">({item.totalReviews})</span>}
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/restaurants/${item.restaurantSlug}/item/${item.menuItemId}`}
            className="font-display text-[16px] font-semibold leading-snug"
          >
            {item.name}
          </Link>
          <span className="shrink-0 text-sm font-semibold tabular text-plum">{formatPkr(item.price)}</span>
        </div>
        <Link href={`/restaurants/${item.restaurantSlug}`} className="mt-0.5 text-[12px] text-ink-2 hover:text-plum">
          {item.restaurantName}
          {item.cuisineTypes.length ? ` · ${item.cuisineTypes.slice(0, 2).join(" / ")}` : ""}
        </Link>
        {item.reason && <p className="mt-1.5 line-clamp-1 text-[11px] font-medium text-coral">{item.reason}</p>}
        <p className="mt-1.5 line-clamp-2 flex-1 text-[12px] text-ink-2">{item.description}</p>
        <div className="mt-2 flex items-center gap-2 text-[11px] text-ink-3">
          <Clock className="h-3.5 w-3.5" />
          <span>{item.restaurantPreparationTime} min</span>
          {item.restaurantMinimumOrder > 0 && <span>· Min {formatPkr(item.restaurantMinimumOrder)}</span>}
        </div>
        <div className="mt-3 flex gap-2">
          <AddToCartButton
            className="flex-1"
            variant="coral"
            disabled={!available}
            restaurant={{
              id: item.restaurantId,
              name: item.restaurantName,
              slug: item.restaurantSlug,
              minimumOrderAmount: item.restaurantMinimumOrder,
            }}
            item={{
              menuItemId: item.menuItemId,
              name: item.name,
              price: item.price,
              image: item.image,
            }}
          />
          <Link href={`/restaurants/${item.restaurantSlug}`} className="shrink-0">
            <span className="inline-flex h-9 items-center rounded-full border border-line px-3 text-[13px] font-semibold text-ink hover:border-brand/30 hover:bg-lilac-soft/60">
              View
            </span>
          </Link>
        </div>
      </div>
    </article>
  );
}
