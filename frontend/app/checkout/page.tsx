"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { AuthGuard } from "@/components/guard";
import { CustomerShell } from "@/components/layout/customer-shell";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/skeleton";
import { formatPkr } from "@/lib/utils";
import { api, getData, getErrorMessage } from "@/services/api";
import { useAuthStore } from "@/store/auth-store";
import { useCartStore } from "@/store/cart-store";
import type { Address, Coupon, Order } from "@/types/api";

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
  const [couponBusy, setCouponBusy] = useState(false);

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
    if (!code.trim()) return;
    setCouponBusy(true);
    try {
      const res = await getData<Coupon>("/coupons/validate", { code: code.trim(), subtotal });
      setCoupon(res.data);
      toast.success("Coupon applied. Final discount is confirmed at checkout.");
    } catch (e) {
      setCoupon(null);
      toast.error(getErrorMessage(e));
    } finally {
      setCouponBusy(false);
    }
  }

  async function placeOrder() {
    if (!cart.restaurantId) return;
    if (!addressId) {
      toast.error("Please select a delivery address.");
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.post<{ data: Order }>("/orders/checkout", {
        restaurantId: cart.restaurantId,
        addressId,
        items: cart.items.map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity })),
        couponCode: coupon?.code || code.trim() || undefined,
        customerNotes: notes.trim() || undefined,
      });
      cart.clear();
      toast.success("Order placed successfully.");
      router.push(`/account/orders/${data.data._id}`);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <CustomerShell>
      <main className="container-kr max-w-5xl py-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-coral">Checkout</p>
        <h1 className="font-display text-[30px] font-semibold">Place your order</h1>
        <p className="mt-1 text-sm text-ink-2">Cash on delivery. Your total is calculated securely by the server.</p>

        {!cart.items.length ? (
          <div className="mt-6">
            <EmptyState title="Nothing to checkout" description="Your cart is empty." action={<Link href="/restaurants"><Button variant="coral">Browse restaurants</Button></Link>} />
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
            <div className="space-y-5">
              <Card>
                <CardBody>
                  <h2 className="font-display text-lg font-semibold">Contact details</h2>
                  <div className="mt-3 grid gap-2 text-sm text-ink-2 sm:grid-cols-2">
                    <div><span className="text-ink-3">Name</span><p className="font-medium text-ink">{user?.fullName}</p></div>
                    <div><span className="text-ink-3">Phone</span><p className="font-medium text-ink">{user?.phone || "—"}</p></div>
                  </div>
                  <p className="mt-3 text-[12px] text-ink-3">Need to change these? Update them in <Link href="/account/profile" className="font-medium text-brand">Profile</Link>.</p>
                </CardBody>
              </Card>

              <Card>
                <CardBody>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-semibold">Delivery address</h2>
                      <p className="text-sm text-ink-2">Where should the rider bring your order?</p>
                    </div>
                    <Link href="/account/addresses?next=%2Fcheckout"><Button variant="outline" size="sm">Manage</Button></Link>
                  </div>
                  <div className="mt-4 grid gap-2">
                    {(addresses.data?.data || []).map((a) => (
                      <label key={a._id} className={`flex min-h-11 cursor-pointer gap-3 rounded-[14px] border p-3 text-sm transition ${addressId === a._id ? "border-brand bg-lilac-soft/40 ring-1 ring-brand/20" : "border-line hover:bg-canvas"}`}>
                        <input type="radio" name="addr" className="mt-0.5 accent-[#774d78]" checked={addressId === a._id} onChange={() => setAddressId(a._id)} />
                        <span>
                          <span className="font-semibold text-ink">{a.label || "Address"}</span>
                          <span className="block text-ink-2">{a.recipientName} · {a.phone}</span>
                          <span className="block text-ink-2">{a.addressLine}{a.area ? `, ${a.area}` : ""}, {a.city || "Bahawalnagar"}</span>
                        </span>
                      </label>
                    ))}
                    {addresses.isLoading && <p className="text-sm text-ink-2">Loading addresses…</p>}
                    {!addresses.isLoading && !addresses.data?.data?.length && (
                      <div className="rounded-[14px] border border-dashed border-line bg-canvas p-5 text-sm text-ink-2">
                        <p className="font-medium text-ink">No delivery address yet</p>
                        <p className="mt-1">Add an address so we know where to deliver.</p>
                        <Link href="/account/addresses?next=%2Fcheckout" className="mt-3 inline-block"><Button size="sm" variant="coral">Add address</Button></Link>
                      </div>
                    )}
                  </div>
                </CardBody>
              </Card>

              <Card>
                <CardBody>
                  <h2 className="font-display text-lg font-semibold">Order notes & coupon</h2>
                  <div className="mt-4 grid gap-4">
                    <Field label="Delivery note (optional)" htmlFor="notes" hint="Example: Call on arrival, or leave at the gate.">
                      <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Any instructions for the restaurant or rider" maxLength={500} />
                    </Field>
                    <Field label="Coupon code (optional)" htmlFor="coupon">
                      <div className="flex gap-2">
                        <Input id="coupon" placeholder="Enter code" value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setCoupon(null); }} />
                        <Button type="button" variant="outline" onClick={applyCoupon} loading={couponBusy} disabled={!code.trim()}>Apply</Button>
                      </div>
                    </Field>
                    {coupon && <p className="rounded-[10px] bg-[#E8F6EF] px-3 py-2 text-sm text-ok">Coupon <strong>{coupon.code}</strong> looks valid. The server will confirm the discount.</p>}
                  </div>
                </CardBody>
              </Card>
            </div>

            <div>
              <Card className="sticky top-24">
                <CardBody>
                  <h2 className="font-display text-lg font-semibold">Order summary</h2>
                  <p className="mt-1 text-sm font-medium text-ink">{cart.restaurantName}</p>
                  <ul className="mt-4 space-y-2 text-sm">
                    {cart.items.map((i) => (
                      <li key={i.menuItemId} className="flex justify-between gap-3 text-ink-2">
                        <span>{i.quantity} × {i.name}</span>
                        <span className="tabular text-ink">{formatPkr(i.price * i.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 border-t border-line pt-3 text-sm">
                    <div className="flex justify-between"><span className="text-ink-2">Estimated subtotal</span><span className="tabular font-medium">{formatPkr(subtotal)}</span></div>
                    <p className="mt-2 text-[12px] text-ink-3">Delivery fee, discount, and final total are calculated by the server.</p>
                  </div>
                  <div className="mt-4 rounded-[12px] bg-canvas px-3 py-2.5 text-[13px] text-ink-2">
                    Payment method: <span className="font-semibold text-ink">Cash on delivery</span>
                  </div>
                  <Button className="mt-4 w-full" variant="coral" disabled={busy || !addressId} loading={busy} onClick={placeOrder}>
                    Place order
                  </Button>
                  {!addressId && <p className="mt-2 text-center text-[12px] text-ink-3">Select or add a delivery address to continue.</p>}
                </CardBody>
              </Card>
            </div>
          </div>
        )}
      </main>
    </CustomerShell>
  );
}
