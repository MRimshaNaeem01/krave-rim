"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useCartStore } from "@/store/cart-store";

export type AiCartRestaurant = {
  id: string;
  name: string;
  slug: string;
  minimumOrderAmount: number;
};

export type AiCartLine = {
  menuItemId: string;
  name: string;
  price: number;
  image: string | null;
};

/**
 * Adds one AI-recommended item to the cart. If the cart already contains a
 * different restaurant, the customer must explicitly confirm replacing it.
 */
export function AddToCartButton({
  restaurant,
  item,
  quantity = 1,
  label = "Add to cart",
  size = "sm",
  variant = "primary",
  className,
  disabled,
}: {
  restaurant: AiCartRestaurant;
  item: AiCartLine;
  quantity?: number;
  label?: string;
  size?: "sm" | "md" | "lg" | "icon";
  variant?: "primary" | "secondary" | "mint" | "outline" | "ghost" | "coral" | "danger";
  className?: string;
  disabled?: boolean;
}) {
  const addItem = useCartStore((s) => s.addItem);
  const replaceAndAdd = useCartStore((s) => s.replaceAndAdd);
  const [confirmOpen, setConfirmOpen] = useState(false);

  function add() {
    const result = addItem(restaurant, item, quantity);
    if (result === "replace-needed") {
      setConfirmOpen(true);
      return;
    }
    toast.success(`${item.name} added to cart`);
  }

  function confirmReplace() {
    replaceAndAdd(restaurant, item, quantity);
    setConfirmOpen(false);
    toast.success("Cart replaced and item added");
  }

  return (
    <>
      <Button
        type="button"
        size={size}
        variant={variant}
        className={className}
        disabled={disabled}
        onClick={add}
      >
        {label}
      </Button>
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Start a new cart?">
        <p className="text-sm text-ink-2">
          Your cart already has items from another kitchen. You can only order from one restaurant at
          a time.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirmOpen(false)}>
            Keep current
          </Button>
          <Button onClick={confirmReplace}>Replace cart</Button>
        </div>
      </Dialog>
    </>
  );
}
