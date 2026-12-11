"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FOOD_FALLBACK } from "@/constants/brand";
import { formatPkr } from "@/lib/utils";
import { useCartStore } from "@/store/cart-store";
import type { AiMealPlan } from "@/types/api";

/** Budget planner result with an explicit add-all-to-cart action. */
export function MealPlanCard({ plan, alternative = false }: { plan: AiMealPlan; alternative?: boolean }) {
  const addItem = useCartStore((s) => s.addItem);
  const replaceAndAdd = useCartStore((s) => s.replaceAndAdd);
  const cartRestaurantId = useCartStore((s) => s.restaurantId);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const restaurant = {
    id: plan.restaurantId,
    name: plan.restaurantName,
    slug: plan.restaurantSlug,
    minimumOrderAmount: plan.restaurantMinimumOrder,
  };
  const conflict = Boolean(cartRestaurantId && cartRestaurantId !== plan.restaurantId);

  function addPlan(replace = false) {
    if (!replace && cartRestaurantId && cartRestaurantId !== plan.restaurantId) {
      setConfirmOpen(true);
      return;
    }
    plan.items.forEach((line, index) => {
      const item = {
        menuItemId: line.menuItemId,
        name: line.name,
        price: line.price,
        image: line.image,
      };
      if (index === 0 && replace) replaceAndAdd(restaurant, item, line.quantity);
      else addItem(restaurant, item, line.quantity);
    });
    setConfirmOpen(false);
    toast.success(`${plan.restaurantName} meal added to cart`);
  }

  function addWithConfirmation() {
    if (conflict) {
      setConfirmOpen(true);
      return;
    }
    addPlan(false);
  }

  return (
    <article className="rounded-[18px] border border-line bg-surface p-4 shadow-[var(--shadow)]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-[17px] font-semibold">{plan.restaurantName}</h3>
            {alternative ? <Badge tone="pending">Closest fit</Badge> : <Badge tone="mint">Within budget</Badge>}
          </div>
          <p className="mt-0.5 text-[12px] text-ink-2">
            Covers {plan.peopleCovered} of {plan.people} {plan.people === 1 ? "person" : "people"} ·{" "}
            {plan.restaurantPreparationTime} min
            {plan.averageRating > 0 ? ` · ${plan.averageRating.toFixed(1)} rating` : ""}
          </p>
        </div>
        <Link href={`/restaurants/${plan.restaurantSlug}`} className="text-[12px] font-semibold text-plum">
          View restaurant
        </Link>
      </div>

      <ul className="mt-3 divide-y divide-line">
        {plan.items.map((line) => (
          <li key={line.menuItemId} className="flex items-center gap-3 py-2">
            <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[10px] bg-peach">
              <Image src={line.image || FOOD_FALLBACK} alt={line.name} fill className="object-cover" sizes="44px" />
            </span>
            <span className="min-w-0 flex-1 text-sm">
              <span className="block truncate font-medium">{line.name}</span>
              <span className="text-[12px] text-ink-2">
                {formatPkr(line.price)} × {line.quantity}
              </span>
            </span>
            <span className="text-sm font-semibold tabular">{formatPkr(line.lineTotal)}</span>
          </li>
        ))}
      </ul>

      <dl className="mt-2 grid gap-1 border-t border-line pt-2 text-[13px]">
        <div className="flex justify-between text-ink-2">
          <dt>Subtotal</dt>
          <dd className="tabular">{formatPkr(plan.subtotal)}</dd>
        </div>
        {plan.discount > 0 && (
          <div className="flex justify-between text-ok">
            <dt>Discount{plan.couponCode ? ` (${plan.couponCode})` : ""}</dt>
            <dd className="tabular">−{formatPkr(plan.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between text-ink-2">
          <dt>Delivery</dt>
          <dd className="tabular">{plan.deliveryFee === 0 ? "Free" : formatPkr(plan.deliveryFee)}</dd>
        </div>
        <div className="flex justify-between font-semibold text-ink">
          <dt>Estimated total</dt>
          <dd className="tabular">{formatPkr(plan.total)}</dd>
        </div>
        <div className="flex justify-between text-ink-2">
          <dt>Budget left</dt>
          <dd className="tabular">{formatPkr(plan.remainingBudget)}</dd>
        </div>
      </dl>

      {plan.notes.length > 0 && (
        <ul className="mt-2 space-y-1 rounded-[12px] bg-cream p-2.5 text-[11px] text-ink-2">
          {plan.notes.slice(0, 3).map((note) => (
            <li key={note}>• {note}</li>
          ))}
        </ul>
      )}

      <Button className="mt-3 w-full" variant="coral" onClick={addWithConfirmation} disabled={!plan.items.length}>
        Add meal to cart
      </Button>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Start a new cart?">
        <p className="text-sm text-ink-2">
          Your cart has items from another kitchen. Adding this meal will replace your current cart.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirmOpen(false)}>
            Keep current
          </Button>
          <Button onClick={() => addPlan(true)}>Replace and add</Button>
        </div>
      </Dialog>
    </article>
  );
}
