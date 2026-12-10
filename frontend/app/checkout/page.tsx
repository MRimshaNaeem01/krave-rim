"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { AuthGuard } from "@/components/guard";
import { CustomerShell } from "@/components/layout/customer-shell";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/skeleton";
import { formatPkr } from "@/lib/utils";
import { api, getData, getErrorMessage } from "@/services/api";
import { useAuthStore } from "@/store/auth-store";
import { useCartStore } from "@/store/cart-store";
import type { Address, Coupon, Order } from "@/types/api";
import Link from "next/link";

export default function CheckoutPage() {
  return (
    <AuthGuard roles={["CUSTOMER"]}>
      <CheckoutInner />
    </AuthGuard>
  );
}

function CheckoutInner() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const cart = useCartStore();
  const [addressId, setAddressId] = useState("");
  const [notes, setNotes] = useState("");
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [busy, setBusy] = useState(false);

  const addresses = useQuery({
    queryKey: ["addresses"],
    queryFn: () => getData<Address[]>("/addresses"),
  });

  const subtotal = cart.items.reduce((n, i) => n + i.price * i.quantity, 0);

  useEffect(() => {
    const list = addresses.data?.data;
    if (!list?.length) return;
    if (list.some((a) => a._id === addressId)) return;
    const preferred = list.find((a) => a.isDefault) ?? list[0];
    setAddressId(preferred._id);
  }, [addresses.data, addressId]);

  async function applyCoupon() {
    try {
      const res = await getData<Coupon>("/coupons/validate", { code, subtotal });
      setCoupon(res.data);
      toast.success("Coupon applied (verified again at checkout)");
    } catch (e) {
      setCoupon(null);
      toast.error(getErrorMessage(e));
    }
  }

  async function placeOrder() {
    if (!cart.restaurantId) return;
    if (!addressId) {
      toast.error("Select a delivery address");
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.post<{ data: Order }>("/orders/checkout", {
        restaurantId: cart.restaurantId,
        addressId,
        items: cart.items.map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity })),
        couponCode: coupon?.code || code || undefined,
        customerNotes: notes || undefined,
      });
      cart.clear();
      toast.success("Order placed");
      router.push(`/account/orders/${data.data._id}`);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <CustomerShell>
      <main className="container-kr max-w-3xl py-8">
        <h1 className="font-display text-[28px] font-semibold">Checkout</h1>
        {!cart.items.length ? (
          <div className="mt-6">
            <EmptyState title="Nothing to checkout" action={<Link href="/restaurants"><Button>Browse</Button></Link>} />
          </div>
        ) : (
          <div className="mt-6 grid gap-5">
            <section className="rounded-[16px] border border-line bg-surface p-5">
              <h2 className="font-semibold">Customer</h2>
              <p className="mt-2 text-sm text-ink-2">
                {user?.fullName} · {user?.phone} · Cash on delivery
              </p>
            </section>
            <section className="rounded-[16px] border border-line bg-surface p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">Delivery address</h2>
                <Link href="/account/addresses?next=%2Fcheckout" className="text-sm text-brand">
                  Manage
                </Link>
              </div>
              <div className="mt-3 grid gap-2">
                {(addresses.data?.data || []).map((a) => (
                  <label key={a._id} className="flex min-h-11 cursor-pointer gap-3 rounded-[12px] border border-line p-3 text-sm">
                    <input type="radio" name="addr" checked={addressId === a._id} onChange={() => setAddressId(a._id)} />
                    <span>
                      <strong>{a.label || "Home"}</strong> — {a.recipientName}, {a.addressLine}, {a.area}, {a.city || "Bahawalnagar"}
                    </span>
                  </label>
                ))}
                {addresses.isLoading && <p className="text-sm text-ink-2">Loading addresses…</p>}
                {!addresses.isLoading && !addresses.data?.data?.length && (
                  <div className="rounded-[12px] border border-dashed border-line p-4 text-sm text-ink-2">
                    No delivery address yet.{" "}
                    <Link href="/account/addresses?next=%2Fcheckout" className="font-semibold text-brand">
                      Add an address
                    </Link>
                  </div>
                )}
              </div>
            </section>
            <section className="rounded-[16px] border border-line bg-surface p-5">
              <Label>Order notes</Label>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
              <div className="mt-4 flex gap-2">
                <Input placeholder="Coupon code" value={code} onChange={(e) => setCode(e.target.value)} />
                <Button type="button" variant="outline" onClick={applyCoupon}>
                  Apply
                </Button>
              </div>
            </section>
            <section className="rounded-[16px] border border-line bg-surface p-5 text-sm">
              <p className="font-semibold">{cart.restaurantName}</p>
              {cart.items.map((i) => (
                <div key={i.menuItemId} className="mt-2 flex justify-between tabular text-ink-2">
                  <span>
                    {i.quantity} × {i.name}
                  </span>
                  <span>{formatPkr(i.price * i.quantity)}</span>
                </div>
              ))}
              <p className="mt-3 text-xs text-ink-2">Estimated subtotal {formatPkr(subtotal)}. Backend confirms delivery fee, discounts, and total. Payment: Cash on delivery.</p>
              <Button className="mt-4 w-full" disabled={busy} onClick={placeOrder}>
                Place COD order
              </Button>
            </section>
          </div>
        )}
      </main>
    </CustomerShell>
  );
}
