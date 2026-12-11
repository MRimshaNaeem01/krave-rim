"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { useMutation } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { formatPkr } from "@/lib/utils";
import { getErrorMessage, mutateData } from "@/services/api";
import { useCartStore } from "@/store/cart-store";
import type { AiReorderPreview } from "@/types/api";

/**
 * Checks a previous order against live availability and prices, then asks the
 * customer to confirm before anything is put in the cart. It never places an
 * order or changes an order status.
 */
export function SmartReorderButton({
  orderId,
  label = "Reorder",
  variant = "outline",
  size = "sm",
  className,
}: {
  orderId: string;
  label?: string;
  variant?: "primary" | "secondary" | "mint" | "outline" | "ghost" | "coral" | "danger";
  size?: "sm" | "md" | "lg" | "icon";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const addItem = useCartStore((s) => s.addItem);
  const replaceAndAdd = useCartStore((s) => s.replaceAndAdd);
  const cartRestaurantId = useCartStore((s) => s.restaurantId);

  const preview = useMutation({
    mutationFn: () => mutateData<AiReorderPreview>("post", "/ai/reorder", { orderId }),
    onSuccess: () => setOpen(true),
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const data = preview.data?.data;

  function addToCart(replace = false) {
    if (!data) return;
    const available = data.items.filter((item) => item.isAvailable && item.currentPrice !== null);
    if (!available.length) {
      toast.error("None of these items are available right now.");
      return;
    }
    if (!replace && cartRestaurantId && cartRestaurantId !== data.restaurantId) {
      setOpen(false);
      setConfirmOpen(true);
      return;
    }
    const restaurant = {
      id: data.restaurantId,
      name: data.restaurantName,
      slug: data.restaurantSlug,
      minimumOrderAmount: data.restaurantMinimumOrder,
    };
    available.forEach((item, index) => {
      const line = {
        menuItemId: item.menuItemId,
        name: item.name,
        price: item.currentPrice as number,
        image: item.image,
      };
      if (index === 0 && replace) replaceAndAdd(restaurant, line, item.quantity);
      else addItem(restaurant, line, item.quantity);
    });
    setOpen(false);
    setConfirmOpen(false);
    toast.success("Available items added to your cart");
  }

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
        disabled={preview.isPending}
        onClick={() => preview.mutate()}
      >
        {preview.isPending ? "Checking…" : label}
      </Button>

      <Dialog open={open} onClose={() => setOpen(false)} title={`Reorder ${data?.orderNumber || ""}`} className="max-w-lg">
        {data && (
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold">{data.restaurantName}</p>
              <Badge tone={data.canReorder ? "open" : "closed"}>
                {data.canReorder ? "Available now" : "Unavailable"}
              </Badge>
            </div>
            <p className="mt-1 text-[13px] text-ink-2">{data.message}</p>

            <ul className="mt-3 max-h-64 divide-y divide-line overflow-y-auto rounded-[12px] border border-line">
              {data.items.map((item) => (
                <li key={item.menuItemId} className="flex items-center justify-between gap-3 p-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {item.quantity} × {item.name}
                    </p>
                    <p className="text-[11px] text-ink-2">
                      {item.isAvailable ? "Available" : "No longer available"}
                      {item.currentPrice !== null && (
                        <>
                          {" · "}
                          {formatPkr(item.currentPrice)}
                          {item.priceChanged && (
                            <span className="text-warn"> (was {formatPkr(item.previousPrice)})</span>
                          )}
                        </>
                      )}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular">
                    {item.currentPrice !== null ? formatPkr(item.currentPrice * item.quantity) : "—"}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-3 grid gap-1 text-[13px]">
              <div className="flex justify-between text-ink-2">
                <dt>Available subtotal</dt>
                <dd className="tabular">{formatPkr(data.availableSubtotal)}</dd>
              </div>
              <div className="flex justify-between text-ink-2">
                <dt>Delivery</dt>
                <dd className="tabular">{data.deliveryFee === 0 ? "Free" : formatPkr(data.deliveryFee)}</dd>
              </div>
              <div className="flex justify-between font-semibold">
                <dt>Estimated total</dt>
                <dd className="tabular">{formatPkr(data.estimatedTotal)}</dd>
              </div>
            </dl>
            <p className="mt-2 text-[11px] text-ink-3">
              Final prices, minimum order and totals are confirmed at checkout. Nothing is ordered
              automatically.
            </p>

            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button variant="coral" disabled={!data.canReorder} onClick={() => addToCart(false)}>
                Add available to cart
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Replace your cart?">
        <p className="text-sm text-ink-2">
          Your cart already has items from another kitchen. Adding this previous order will replace
          your current cart.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirmOpen(false)}>
            Keep current
          </Button>
          <Button onClick={() => addToCart(true)}>Replace and add</Button>
        </div>
      </Dialog>
    </>
  );
}
