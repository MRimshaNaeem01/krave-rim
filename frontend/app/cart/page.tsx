"use client";

import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { CustomerShell } from "@/components/layout/customer-shell";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/skeleton";
import { formatPkr } from "@/lib/utils";
import { useCartStore } from "@/store/cart-store";
import { getData } from "@/services/api";
import type { PublicSettings } from "@/types/api";

export default function CartPage() {
  const items = useCartStore((s) => s.items);
  const name = useCartStore((s) => s.restaurantName);
  const slug = useCartStore((s) => s.restaurantSlug);
  const min = useCartStore((s) => s.minimumOrderAmount);
  const setQty = useCartStore((s) => s.setQty);
  const remove = useCartStore((s) => s.remove);
  const clear = useCartStore((s) => s.clear);
  const subtotal = items.reduce((n, i) => n + i.price * i.quantity, 0);
  const settings = useQuery({
    queryKey: ["settings-public"],
    queryFn: () => getData<PublicSettings>("/settings/public"),
  });
  const delivery = settings.data?.data.deliveryFee ?? 0;
  const freeAt = settings.data?.data.freeDeliveryThreshold ?? 0;
  const fee = freeAt && subtotal >= freeAt ? 0 : delivery;
  const belowMin = subtotal < min;
  const total = subtotal + fee;

  return (
    <CustomerShell>
      <main className="container-kr max-w-5xl py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-coral">Your order</p>
            <h1 className="font-display text-[30px] font-semibold">Cart</h1>
            {name && <p className="mt-1 text-sm text-ink-2">From <Link href={slug ? `/restaurants/${slug}` : "/restaurants"} className="font-medium text-brand hover:underline">{name}</Link></p>}
          </div>
          {items.length > 0 && (
            <button onClick={clear} className="text-sm font-medium text-ink-3 hover:text-danger">Clear cart</button>
          )}
        </div>

        {!items.length ? (
          <EmptyState
            title="Your cart is empty"
            description="Add something tasty from a nearby kitchen."
            action={<Link href="/restaurants"><Button variant="coral">Browse restaurants</Button></Link>}
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
            <Card>
              <CardBody className="p-0">
                <ul className="divide-y divide-line">
                  {items.map((i) => (
                    <li key={i.menuItemId} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="font-medium text-ink">{i.name}</p>
                        <p className="mt-0.5 text-sm text-ink-2 tabular">{formatPkr(i.price)} each</p>
                      </div>
                      <div className="flex items-center justify-between gap-4 sm:justify-end">
                        <div className="inline-flex items-center rounded-full border border-line bg-canvas">
                          <button type="button" className="grid h-9 w-9 place-items-center rounded-full text-ink-2 hover:bg-lilac-soft" onClick={() => setQty(i.menuItemId, Math.max(0, i.quantity - 1))} aria-label={`Decrease ${i.name}`}>
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="w-8 text-center text-sm font-semibold tabular">{i.quantity}</span>
                          <button type="button" className="grid h-9 w-9 place-items-center rounded-full text-ink-2 hover:bg-lilac-soft" onClick={() => setQty(i.menuItemId, i.quantity + 1)} aria-label={`Increase ${i.name}`}>
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="w-24 text-right font-semibold tabular">{formatPkr(i.price * i.quantity)}</p>
                        <button type="button" onClick={() => remove(i.menuItemId)} className="grid h-9 w-9 place-items-center rounded-full text-ink-3 hover:bg-[#FDECEC] hover:text-danger" aria-label={`Remove ${i.name}`}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>

            <div className="space-y-4">
              <Card>
                <CardBody>
                  <h2 className="font-display text-lg font-semibold">Order summary</h2>
                  <div className="mt-4 space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-ink-2">Subtotal</span><span className="tabular">{formatPkr(subtotal)}</span></div>
                    <div className="flex justify-between">
                      <span className="text-ink-2">Delivery fee</span>
                      <span className="tabular">{fee === 0 ? <span className="font-medium text-ok">Free</span> : formatPkr(fee)}</span>
                    </div>
                    {freeAt > 0 && fee > 0 && <p className="text-[12px] text-ink-3">Free delivery on orders over {formatPkr(freeAt)}.</p>}
                    <div className="border-t border-line pt-3 flex justify-between font-semibold text-[15px]">
                      <span>Estimated total</span><span className="tabular">{formatPkr(total)}</span>
                    </div>
                  </div>
                  <p className="mt-3 text-[12px] text-ink-3">Final total, delivery fee, and any discount are confirmed by the server at checkout.</p>
                  {belowMin && (
                    <div className="mt-4 rounded-[12px] bg-[#FFF6E5] px-3 py-2.5 text-sm text-[#8A5A00]">
                      Minimum order for this restaurant is {formatPkr(min)}. Add {formatPkr(min - subtotal)} more to continue.
                    </div>
                  )}
                  <Link href="/checkout" className="mt-4 block">
                    <Button className="w-full" variant="coral" disabled={belowMin}>Proceed to checkout</Button>
                  </Link>
                  <Link href={slug ? `/restaurants/${slug}` : "/restaurants"} className="mt-2 block">
                    <Button className="w-full" variant="ghost">Add more items</Button>
                  </Link>
                </CardBody>
              </Card>
            </div>
          </div>
        )}
      </main>
    </CustomerShell>
  );
}
