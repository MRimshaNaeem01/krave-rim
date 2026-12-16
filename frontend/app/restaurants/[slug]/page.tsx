"use client";

import { useQuery } from "@tanstack/react-query";
import { Clock, Heart, MapPin, Search, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useFavoriteIds, useToggleFavorite } from "@/hooks/use-favorites";
import { cn } from "@/lib/utils";
import { CustomerShell } from "@/components/layout/customer-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/skeleton";
import { coverFor, FOOD_FALLBACK } from "@/constants/brand";
import { formatPkr, idOf } from "@/lib/utils";
import { getData } from "@/services/api";
import { useCartStore } from "@/store/cart-store";
import type { Category, MenuItem, Restaurant, Review } from "@/types/api";

export default function RestaurantDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [replaceOpen, setReplaceOpen] = useState(false);
  const [pending, setPending] = useState<MenuItem | null>(null);
  const [cat, setCat] = useState<string>("");
  const [menuSearch, setMenuSearch] = useState("");

  const restaurantQ = useQuery({
    queryKey: ["restaurant", slug],
    queryFn: () => getData<Restaurant>(`/restaurants/${slug}`),
  });
  const restaurant = restaurantQ.data?.data;
  const restId = restaurant?._id;

  const catsQ = useQuery({
    queryKey: ["categories", restId],
    enabled: !!restId,
    queryFn: () => getData<Category[]>(`/restaurants/${restId}/categories`),
  });
  const menuQ = useQuery({
    queryKey: ["menu", restId],
    enabled: !!restId,
    queryFn: () => getData<MenuItem[]>(`/restaurants/${restId}/menu`),
  });
  const reviewsQ = useQuery({
    queryKey: ["reviews", restId],
    enabled: !!restId,
    queryFn: () => getData<Review[]>(`/restaurants/${restId}/reviews`),
  });

  const favIds = useFavoriteIds();
  const toggleFav = useToggleFavorite();
  const isFav = !!restId && (favIds.data || []).includes(restId);

  const addItem = useCartStore((s) => s.addItem);
  const replaceAndAdd = useCartStore((s) => s.replaceAndAdd);
  const cartItems = useCartStore((s) => s.items);
  const cartName = useCartStore((s) => s.restaurantName);
  const subtotal = cartItems.reduce((n, i) => n + i.price * i.quantity, 0);
  const cartCount = cartItems.reduce((n, i) => n + i.quantity, 0);

  const items = useMemo(() => {
    const list = menuQ.data?.data || [];
    const q = menuSearch.trim().toLowerCase();
    return list.filter((i) => {
      if (cat && idOf(i.categoryId) !== cat) return false;
      if (q && !`${i.name} ${i.description || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menuQ.data, cat, menuSearch]);

  function tryAdd(item: MenuItem) {
    if (!restaurant) return;
    if (!item.isAvailable) return;
    const result = addItem(
      { id: restaurant._id, name: restaurant.name, slug: restaurant.slug, minimumOrderAmount: restaurant.minimumOrderAmount },
      { menuItemId: item._id, name: item.name, price: item.price, image: item.image },
    );
    if (result === "replace-needed") {
      setPending(item);
      setReplaceOpen(true);
      return;
    }
    toast.success(`${item.name} added to cart`);
  }

  function confirmReplace() {
    if (!restaurant || !pending) return;
    replaceAndAdd(
      { id: restaurant._id, name: restaurant.name, slug: restaurant.slug, minimumOrderAmount: restaurant.minimumOrderAmount },
      { menuItemId: pending._id, name: pending.name, price: pending.price, image: pending.image },
    );
    toast.success("Cart updated with the new item.");
    setReplaceOpen(false);
    setPending(null);
  }

  if (restaurantQ.isLoading) {
    return (
      <CustomerShell>
        <div className="container-kr py-8"><Skeleton className="h-64 rounded-[24px]" /><div className="mt-6 grid gap-3">{Array.from({length:4}).map((_,i)=><Skeleton key={i} className="h-28" />)}</div></div>
      </CustomerShell>
    );
  }
  if (restaurantQ.isError || !restaurant) {
    return (
      <CustomerShell>
        <div className="container-kr py-10">
          <ErrorState message="This restaurant could not be found or is not available right now." onRetry={() => restaurantQ.refetch()} />
          <Link href="/restaurants" className="mt-4 inline-block"><Button variant="outline">Browse restaurants</Button></Link>
        </div>
      </CustomerShell>
    );
  }

  const closed = !restaurant.isOpen || restaurant.isTemporarilyPaused;
  const cover = coverFor(restaurant.cuisineTypes, restaurant.coverImage);

  return (
    <CustomerShell>
      <main className="container-kr py-6 pb-28 lg:pb-10">
        <div className="relative overflow-hidden rounded-[24px] bg-night">
          <div className="relative aspect-[16/8] md:aspect-[21/8]">
            <Image src={cover} alt={restaurant.name} fill className="object-cover opacity-90" priority sizes="100vw" />
            <div className="absolute inset-0 bg-gradient-to-t from-night/85 via-night/25 to-transparent" />
          </div>
          <button
            type="button"
            onClick={() => toggleFav.mutate(restaurant._id)}
            className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/95 shadow-sm transition hover:scale-[1.02]"
            aria-label={isFav ? "Remove from favourites" : "Save restaurant"}
          >
            <Heart className={cn("h-5 w-5", isFav ? "fill-coral text-coral" : "text-night")} />
          </button>
          <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={closed ? "closed" : "open"}>{closed ? "Closed now" : "Open"}</Badge>
              {restaurant.isTemporarilyPaused && <Badge tone="pending">Temporarily paused</Badge>}
            </div>
            <h1 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">{restaurant.name}</h1>
            <p className="mt-1 max-w-2xl text-sm text-white/80">{restaurant.description || "Local kitchen on KraveRim."}</p>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-white/85">
              <span className="inline-flex items-center gap-1"><Star className="h-4 w-4 fill-warn text-warn" /> {restaurant.averageRating?.toFixed(1) || "New"} <span className="text-white/65">({restaurant.totalReviews} reviews)</span></span>
              <span className="inline-flex items-center gap-1"><Clock className="h-4 w-4" /> {restaurant.estimatedPreparationTime} min prep</span>
              <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" /> {restaurant.address || "Bahawalnagar"}</span>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 text-[13px] text-ink-2">
          <span className="rounded-full bg-surface px-3 py-1.5 ring-1 ring-line">Min. order {formatPkr(restaurant.minimumOrderAmount)}</span>
          <span className="rounded-full bg-surface px-3 py-1.5 ring-1 ring-line">{restaurant.deliveryAvailability ? "Delivery available" : "Delivery unavailable"}</span>
          {restaurant.cuisineTypes?.length > 0 && <span className="rounded-full bg-surface px-3 py-1.5 ring-1 ring-line">{restaurant.cuisineTypes.join(" · ")}</span>}
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold">Menu</h2>
                <p className="text-sm text-ink-2">Choose items from this kitchen. You can order from one restaurant at a time.</p>
              </div>
              <div className="relative w-full sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
                <Input value={menuSearch} onChange={(e) => setMenuSearch(e.target.value)} placeholder="Search menu" className="pl-9" aria-label="Search menu items" />
              </div>
            </div>

            <div className="sticky top-[72px] z-10 -mx-1 mt-4 flex gap-2 overflow-x-auto bg-canvas/95 px-1 py-2 backdrop-blur">
              <button className={cn("rounded-full px-3.5 py-2 text-sm font-medium transition", !cat ? "bg-plum text-white" : "bg-surface text-ink-2 ring-1 ring-line hover:bg-lilac-soft")} onClick={() => setCat("")}>All</button>
              {(catsQ.data?.data || []).map((c) => (
                <button key={c._id} className={cn("rounded-full px-3.5 py-2 text-sm font-medium whitespace-nowrap transition", cat === c._id ? "bg-plum text-white" : "bg-surface text-ink-2 ring-1 ring-line hover:bg-lilac-soft")} onClick={() => setCat(c._id)}>
                  {c.name}
                </button>
              ))}
            </div>

            {menuQ.isLoading ? (
              <div className="mt-4 grid gap-3">{Array.from({length:4}).map((_,i)=><Skeleton key={i} className="h-28" />)}</div>
            ) : (
              <div className="mt-4 grid gap-3">
                {items.map((item) => {
                  const unavailable = closed || !item.isAvailable;
                  return (
                    <div key={item._id} className="flex gap-4 rounded-[18px] border border-line bg-surface p-3 shadow-[var(--shadow)] sm:p-4">
                      <Link href={`/restaurants/${slug}/item/${item._id}`} className="relative h-24 w-28 shrink-0 overflow-hidden rounded-[14px] bg-peach sm:h-28 sm:w-32">
                        <Image src={item.image || FOOD_FALLBACK} alt={item.name} fill className="object-cover" sizes="128px" />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <Link href={`/restaurants/${slug}/item/${item._id}`} className="font-semibold text-ink hover:text-plum">{item.name}</Link>
                            {item.isFeatured && <span className="ml-2 rounded-full bg-peach px-2 py-0.5 text-[10px] font-semibold text-orange">Popular</span>}
                          </div>
                          {!item.isAvailable && <Badge tone="closed">Unavailable</Badge>}
                        </div>
                        <p className="mt-1 line-clamp-2 text-sm text-ink-2">{item.description || "Freshly prepared by the kitchen."}</p>
                        <div className="mt-3 flex items-center justify-between gap-3">
                          <p className="text-[15px] font-semibold tabular text-plum">{formatPkr(item.price)}</p>
                          <Button size="sm" variant={unavailable ? "outline" : "primary"} disabled={unavailable} onClick={() => tryAdd(item)}>
                            {closed ? "Closed" : item.isAvailable ? "Add to cart" : "Unavailable"}
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {!items.length && (
                  <EmptyState title="No menu items found" description={menuSearch || cat ? "Try a different search or category." : "This restaurant hasn't added menu items yet."} />
                )}
              </div>
            )}

            <section className="mt-10" id="reviews">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-semibold">Reviews</h2>
                  <p className="text-sm text-ink-2">{restaurant.totalReviews} review{restaurant.totalReviews === 1 ? "" : "s"} · Average {restaurant.averageRating?.toFixed(1) || "0.0"} / 5</p>
                </div>
              </div>
              <div className="mt-4 grid gap-3">
                {(reviewsQ.data?.data || []).map((r) => (
                  <div key={r._id} className="rounded-[18px] border border-line bg-surface p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <div className="flex text-warn" aria-label={`${r.rating} out of 5 stars`}>
                          {Array.from({ length: 5 }).map((_, i) => <Star key={i} className={cn("h-4 w-4", i < r.rating ? "fill-warn" : "text-line")} />)}
                        </div>
                        <span className="text-sm font-medium text-ink">{r.rating}/5</span>
                      </div>
                      <span className="text-xs text-ink-3">{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ""}</span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-ink-2">{r.comment || "No written comment."}</p>
                  </div>
                ))}
                {!reviewsQ.isLoading && !reviewsQ.data?.data?.length && <EmptyState title="No reviews yet" description="Reviews from customers will appear here after completed orders." />}
              </div>
            </section>
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-[88px] rounded-[20px] border border-line bg-surface p-5 shadow-[var(--shadow)]">
              <p className="font-display text-lg font-semibold">Your cart</p>
              <p className="mt-1 text-sm text-ink-2">{cartName ? `From ${cartName}` : "Add items from this kitchen."}</p>
              <div className="mt-4 space-y-2">
                {cartItems.slice(0, 4).map((i) => (
                  <div key={i.menuItemId} className="flex justify-between gap-3 text-sm">
                    <span className="truncate text-ink-2">{i.quantity} × {i.name}</span>
                    <span className="tabular text-ink">{formatPkr(i.price * i.quantity)}</span>
                  </div>
                ))}
                {cartItems.length > 4 && <p className="text-xs text-ink-3">+{cartItems.length - 4} more items</p>}
              </div>
              <div className="mt-4 border-t border-line pt-3 flex justify-between font-semibold">
                <span>Subtotal</span><span className="tabular">{formatPkr(subtotal)}</span>
              </div>
              <Link href="/cart" className="mt-4 block">
                <Button className="w-full" variant="coral" disabled={!cartItems.length}>View cart</Button>
              </Link>
              {!cartItems.length && <p className="mt-2 text-center text-[12px] text-ink-3">Your cart is empty.</p>}
            </div>
          </aside>
        </div>
      </main>

      {cartCount > 0 && (
        <div className="fixed inset-x-4 bottom-[calc(76px+env(safe-area-inset-bottom))] z-30 lg:hidden">
          <Link href="/cart" className="flex min-h-12 items-center justify-between rounded-[16px] bg-plum px-4 text-sm text-white shadow-[0_12px_28px_rgba(42,24,44,0.3)]">
            <span className="font-medium">{cartCount} item{cartCount === 1 ? "" : "s"} · View cart</span>
            <span className="tabular font-semibold">{formatPkr(subtotal)}</span>
          </Link>
        </div>
      )}

      <Dialog open={replaceOpen} onClose={() => setReplaceOpen(false)} title="Replace cart items?" description="Your cart has items from another restaurant. You can only order from one restaurant at a time.">
        <div className="rounded-[12px] bg-canvas p-3 text-sm text-ink-2">
          Current cart: <span className="font-medium text-ink">{cartName || "Another restaurant"}</span>
        </div>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setReplaceOpen(false)}>Keep current cart</Button>
          <Button variant="coral" onClick={confirmReplace}>Replace and add item</Button>
        </div>
      </Dialog>
    </CustomerShell>
  );
}
