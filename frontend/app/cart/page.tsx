"use client";

import Link from "next/link";
import { CustomerShell } from "@/components/layout/customer-shell";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/skeleton";
import { formatPkr } from "@/lib/utils";
import { useCartStore } from "@/store/cart-store";
import { useQuery } from "@tanstack/react-query";
import { getData } from "@/services/api";
import type { PublicSettings } from "@/types/api";

export default function CartPage() {
  const items = useCartStore((s) => s.items);
  const name = useCartStore((s) => s.restaurantName);
  const slug = useCartStore((s) => s.restaurantSlug);
  const min = useCartStore((s) => s.minimumOrderAmount);
  const setQty = useCartStore((s) => s.setQty);
  const remove = useCartStore((s) => s.remove);
  const subtotal = items.reduce((n, i) => n + i.price * i.quantity, 0);
  const settings = useQuery({
    queryKey: ["settings-public"],
    queryFn: () => getData<PublicSettings>("/settings/public"),
  });
  const delivery = settings.data?.data.deliveryFee ?? 0;
  const freeAt = settings.data?.data.freeDeliveryThreshold ?? 0;
  const fee = freeAt && subtotal >= freeAt ? 0 : delivery;
  const belowMin = subtotal < min;

  return (
    <CustomerShell>
      <main className="container-kr max-w-3xl py-8">
        <h1 className="font-display text-[28px] font-semibold">Cart</h1>
        {!items.length ? (
          <div className="mt-6">
            <EmptyState title="Your cart is empty" description="Add dishes from one restaurant." action={<Link href="/restaurants"><Button>Browse restaurants</Button></Link>} />
          </div>
        ) : (
          <>
            <p className="mt-2 text-sm text-ink-2">
              Ordering from{" "}
              <Link href={`/restaurants/${slug}`} className="text-brand">
                {name}
              </Link>
            </p>
            <div className="mt-5 grid gap-3">
              {items.map((i) => (
                <div key={i.menuItemId} className="flex items-center gap-3 rounded-[16px] border border-line bg-surface p-4">
                  <div className="flex-1">
                    <p className="font-medium">{i.name}</p>
                    <p className="text-sm tabular text-ink-2">{formatPkr(i.price)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="icon" variant="outline" onClick={() => setQty(i.menuItemId, i.quantity - 1)}>
                      −
                    </Button>
                    <span className="w-6 text-center text-sm">{i.quantity}</span>
                    <Button size="icon" variant="outline" onClick={() => setQty(i.menuItemId, i.quantity + 1)}>
                      +
                    </Button>
                  </div>
                  <button className="text-xs text-danger" onClick={() => remove(i.menuItemId)}>
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-6 rounded-[16px] border border-line bg-surface p-5 text-sm">
              <Link href="/restaurants" className="text-sm text-brand">
                Continue shopping
              </Link>
              <Row label="Subtotal" value={formatPkr(subtotal)} />
              <Row label="Delivery" value={formatPkr(fee)} />
              <Row label="Estimated total" value={formatPkr(subtotal + fee)} bold />
              <p className="mt-2 text-xs text-ink-2">Final prices are calculated by the backend at checkout.</p>
              {belowMin && <p className="mt-2 text-sm text-warn">Minimum order is {formatPkr(min)}.</p>}
              <Link href="/checkout">
                <Button className="mt-4 w-full" disabled={belowMin}>
                  Checkout (COD)
                </Button>
              </Link>
            </div>
          </>
        )}
      </main>
    </CustomerShell>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between py-1 tabular ${bold ? "font-semibold" : "text-ink-2"}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
