"use client";

import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, MapPin, Search } from "lucide-react";
import { CustomerShell } from "@/components/layout/customer-shell";
import { RestaurantCard } from "@/components/restaurant-card";
import { Button } from "@/components/ui/button";
import { ErrorState, Skeleton } from "@/components/ui/skeleton";
import { CATEGORIES, CITY } from "@/constants/brand";
import { formatPkr } from "@/lib/utils";
import { getData } from "@/services/api";
import type { PublicSettings, Restaurant } from "@/types/api";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function HomePage() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const restaurants = useQuery({
    queryKey: ["restaurants", "home"],
    queryFn: () => getData<Restaurant[]>("/restaurants", { limit: 6, sort: "rating" }),
  });
  const settings = useQuery({
    queryKey: ["settings-public"],
    queryFn: () => getData<PublicSettings>("/settings/public"),
  });

  const featured = restaurants.data?.data || [];

  return (
    <CustomerShell>
      <main>
        <section className="hero-mesh relative overflow-hidden text-white">
          <div className="container-kr mx-auto max-w-2xl py-16 text-center lg:py-20">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-coral">
              <MapPin className="h-3.5 w-3.5" /> {CITY} · COD
            </p>
            <h1 className="font-display text-[42px] font-semibold leading-[0.95] sm:text-[56px]">
              Hungry? <span className="text-coral">Rim it.</span>
            </h1>
            <p className="mx-auto mt-4 max-w-md text-[15px] text-white/75">
              Neighbourhood kitchens, hot plates, a rider at the door. A local food house for {CITY}.
            </p>
            <form
              className="mx-auto mt-7 flex max-w-xl flex-col gap-2 rounded-[28px] bg-white p-2 shadow-[0_20px_50px_rgba(0,0,0,0.25)] sm:flex-row sm:items-center"
              onSubmit={(e) => {
                e.preventDefault();
                router.push(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : "/restaurants");
              }}
            >
              <div className="flex flex-1 items-center gap-2 px-3 text-ink">
                <Search className="h-5 w-5 text-coral" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="What are you craving?"
                  className="h-12 w-full bg-transparent text-[15px] outline-none"
                  aria-label="Search food"
                />
              </div>
              <Button type="submit" variant="coral" size="lg" className="w-full sm:w-auto">
                Find food
              </Button>
            </form>
            <p className="mt-3 text-xs text-white/55">
              From {formatPkr(settings.data?.data.deliveryFee ?? 100)} delivery · Min{" "}
              {formatPkr(settings.data?.data.minimumOrderAmount ?? 300)}
            </p>
          </div>
        </section>

        <section className="container-kr relative z-10 -mt-6">
          <div className="rounded-[24px] bg-surface p-4 shadow-[0_16px_40px_rgba(42,24,44,0.08)] ring-1 ring-black/5 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">Crave a cuisine</h2>
              <Link href="/restaurants" className="text-xs font-semibold text-coral">
                All kitchens
              </Link>
            </div>
            <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
              {CATEGORIES.map((c) => (
                <Link
                  key={c.name}
                  href={`/restaurants?cuisine=${encodeURIComponent(c.query)}`}
                  className="w-[92px] shrink-0 text-center"
                >
                  <span className="relative mx-auto block h-[84px] w-[84px] overflow-hidden rounded-[28px] bg-peach">
                    <Image src={c.image} alt="" fill className="object-cover" sizes="84px" />
                  </span>
                  <span className="mt-2 block text-[12px] font-semibold">{c.name}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="container-kr py-12">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-coral">Tonight’s table</p>
              <h2 className="font-display text-[28px] font-semibold">Kitchens on the rim</h2>
            </div>
            <Link href="/restaurants" className="inline-flex items-center gap-1 text-sm font-semibold text-night">
              See all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {restaurants.isError && <ErrorState message="Could not load restaurants." onRetry={() => restaurants.refetch()} />}
          {restaurants.isLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-72" />
              ))}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((r) => (
                <RestaurantCard key={r._id} restaurant={r} />
              ))}
            </div>
          )}
          {!restaurants.isLoading && !featured.length && (
            <p className="mt-4 text-sm text-ink-2">No approved restaurants yet. Seed the backend or wait for admin approval.</p>
          )}
        </section>
      </main>
    </CustomerShell>
  );
}
