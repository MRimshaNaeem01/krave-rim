"use client";

import Image from "next/image";
import Link from "next/link";
import { AddToCartButton } from "@/components/ai/add-to-cart-button";
import { FOOD_FALLBACK } from "@/constants/brand";
import { formatPkr } from "@/lib/utils";

export type MiniFoodItem = {
  menuItemId: string;
  name: string;
  price: number;
  image: string | null;
  restaurantId: string;
  restaurantName: string;
  restaurantSlug: string;
  restaurantMinimumOrder: number;
};

/** Compact dish row used for chat history, where full live details are not stored. */
export function MiniFoodRow({ item }: { item: MiniFoodItem }) {
  return (
    <div className="flex items-center gap-3 rounded-[14px] border border-line bg-surface p-2.5">
      <Link
        href={`/restaurants/${item.restaurantSlug}/item/${item.menuItemId}`}
        className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[10px] bg-peach"
      >
        <Image src={item.image || FOOD_FALLBACK} alt={item.name} fill className="object-cover" sizes="56px" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link
          href={`/restaurants/${item.restaurantSlug}/item/${item.menuItemId}`}
          className="block truncate text-sm font-medium"
        >
          {item.name}
        </Link>
        <Link
          href={`/restaurants/${item.restaurantSlug}`}
          className="block truncate text-[12px] text-ink-2 hover:text-plum"
        >
          {item.restaurantName}
        </Link>
        <p className="text-[12px] font-semibold tabular text-plum">{formatPkr(item.price)}</p>
      </div>
      <AddToCartButton
        label="Add"
        variant="coral"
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
    </div>
  );
}
