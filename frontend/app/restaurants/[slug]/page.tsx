"use client";

import { useQuery } from "@tanstack/react-query";
import { Heart } from "lucide-react";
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
import { ErrorState, Skeleton } from "@/components/ui/skeleton";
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

  const items = useMemo(() => {
    const list = menuQ.data?.data || [];
    if (!cat) return list;
    return list.filter((i) => idOf(i.categoryId) === cat);
  }, [menuQ.data, cat]);

  function tryAdd(item: MenuItem) {
    if (!restaurant) return;
    const result = addItem(
      { id: restaurant._id, name: restaurant.name, slug: restaurant.slug, minimumOrderAmount: restaurant.minimumOrderAmount },
      { menuItemId: item._id, name: item.name, price: item.price, image: item.image },
    );
    if (result === "replace-needed") {
      setPending(item);
      setReplaceOpen(true);
      return;
    }
    toast.success(`${item.name} added`);
  }

  function confirmReplace() {
    if (!restaurant || !pending) return;
    replaceAndAdd(
      { id: restaurant._id, name: restaurant.name, slug: restaurant.slug, minimumOrderAmount: restaurant.minimumOrderAmount },
      { menuItemId: pending._id, name: pending.name, price: pending.price, image: pending.image },
    );
    toast.success("Cart replaced");
    setReplaceOpen(false);
    setPending(null);
  }

  if (restaurantQ.isLoading) {
    return (
      <CustomerShell>
        <div className="container-kr py-10">
          <Skeleton className="h-56" />
        </div>
      </CustomerShell>
    );
  }
  if (restaurantQ.isError || !restaurant) {
    return (
      <CustomerShell>
        <div className="container-kr py-10">
          <ErrorState message="Restaurant not found or not approved yet." />
        </div>
      </CustomerShell>
    );
  }

  const closed = !restaurant.isOpen || restaurant.isTemporarilyPaused;
  const cover = coverFor(restaurant.cuisineTypes, restaurant.coverImage);

  return (
    <CustomerShell>
      <main className="container-kr py-6 pb-28 lg:pb-10">
        <div className="relative aspect-[16/9] overflow-hidden rounded-[24px] md:aspect-[21/9]">
          <Image src={cover} alt={restaurant.name} fill className="object-cover" priority />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
          <button
            type="button"
            onClick={() => toggleFav.mutate(restaurant._id)}
            className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/95"
            aria-label={isFav ? "Remove favourite" : "Save restaurant"}
          >
            <Heart className={cn("h-5 w-5", isFav ? "fill-coral text-coral" : "text-night")} />
          </button>
          <div className="absolute bottom-4 left-4 right-4 text-white">
            <div className="flex items-center gap-2">
              <Badge tone={closed ? "closed" : "open"}>{closed ? "Closed" : "Open"}</Badge>
              <span className="text-xs text-white/80">{restaurant.cuisineTypes.join(" · ")}</span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-semibold">{restaurant.name}</h1>
            <p className="mt-1 max-w-2xl text-sm text-white/80">{restaurant.description}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-sm text-ink-2">
          <span>Prep {restaurant.estimatedPreparationTime} min</span>
          <span className="tabular">Min {formatPkr(restaurant.minimumOrderAmount)}</span>
          <span>
            {restaurant.averageRating?.toFixed(1)} · {restaurant.totalReviews} reviews
          </span>
          <span>{restaurant.address}</span>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div>
            <div className="sticky top-[76px] z-10 -mx-1 flex gap-2 overflow-x-auto bg-cream/90 py-2 backdrop-blur">
              <button className={`rounded-full px-3 py-2 text-sm ${!cat ? "bg-plum text-white" : "bg-surface border border-line"}`} onClick={() => setCat("")}>
                All
              </button>
              {(catsQ.data?.data || []).map((c) => (
                <button
                  key={c._id}
                  className={`rounded-full px-3 py-2 text-sm ${cat === c._id ? "bg-plum text-white" : "bg-surface border border-line"}`}
                  onClick={() => setCat(c._id)}
                >
                  {c.name}
                </button>
              ))}
            </div>
            <div className="mt-4 grid gap-3">
              {items.map((item) => (
                <div key={item._id} className="flex gap-4 rounded-[16px] border border-line bg-surface p-3">
                  <Link href={`/restaurants/${slug}/item/${item._id}`} className="relative aspect-[4/3] h-24 w-28 shrink-0 overflow-hidden rounded-[12px]">
                    <Image src={item.image || FOOD_FALLBACK} alt={item.name} fill className="object-cover" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link href={`/restaurants/${slug}/item/${item._id}`} className="font-medium">
                      {item.name}
                    </Link>
                    <p className="mt-1 line-clamp-2 text-sm text-ink-2">{item.description}</p>
                    <p className="mt-2 text-sm font-semibold tabular text-plum">{formatPkr(item.price)}</p>
                  </div>
                  <Button size="sm" className="self-center" disabled={closed || !item.isAvailable} onClick={() => tryAdd(item)}>
                    {item.isAvailable ? "Add" : "Unavailable"}
                  </Button>
                </div>
              ))}
            </div>
            <section className="mt-10">
              <h2 className="font-display text-lg font-semibold">Reviews</h2>
              <div className="mt-3 grid gap-3">
                {(reviewsQ.data?.data || []).map((r) => (
                  <div key={r._id} className="rounded-[16px] border border-line bg-surface p-4 text-sm">
                    <p className="font-medium">{r.rating}/5</p>
                    <p className="mt-1 text-ink-2">{r.comment}</p>
                  </div>
                ))}
                {!reviewsQ.data?.data?.length && <p className="text-sm text-ink-2">No reviews yet.</p>}
              </div>
            </section>
          </div>
          <aside className="hidden lg:block">
            <div className="sticky top-[88px] rounded-[16px] border border-line bg-surface p-5 shadow-[var(--shadow)]">
              <p className="text-sm font-semibold">Your cart</p>
              <p className="mt-1 text-xs text-ink-2">{cartName || "Empty — add from this kitchen"}</p>
              <p className="mt-4 font-display text-xl font-semibold tabular">{formatPkr(subtotal)}</p>
              <Link href="/cart">
                <Button className="mt-4 w-full" disabled={!cartItems.length}>
                  View cart
                </Button>
              </Link>
            </div>
          </aside>
        </div>
      </main>
      {!!cartItems.length && (
        <Link
          href="/cart"
          className="fixed inset-x-4 bottom-20 z-30 flex min-h-12 items-center justify-between rounded-[14px] bg-plum px-4 text-sm text-white shadow-lg lg:hidden"
        >
          <span>{cartItems.reduce((n, i) => n + i.quantity, 0)} items</span>
          <span className="tabular font-semibold">{formatPkr(subtotal)}</span>
        </Link>
      )}
      <Dialog open={replaceOpen} onClose={() => setReplaceOpen(false)} title="Start a new cart?">
        <p className="text-sm text-ink-2">Your cart has items from another restaurant. You can only order from one restaurant at a time.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setReplaceOpen(false)}>
            Keep current
          </Button>
          <Button onClick={confirmReplace}>Replace cart</Button>
        </div>
      </Dialog>
    </CustomerShell>
  );
}
