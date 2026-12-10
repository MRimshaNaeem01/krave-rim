"use client";

import { useQuery } from "@tanstack/react-query";
import { useSearchParams, useRouter } from "next/navigation";
import { Suspense } from "react";
import { CustomerShell } from "@/components/layout/customer-shell";
import { RestaurantCard } from "@/components/restaurant-card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/skeleton";
import { Select } from "@/components/ui/input";
import { PageHeader } from "@/components/shared/page-header";
import { CUISINES } from "@/constants/brand";
import { getData } from "@/services/api";
import type { Restaurant } from "@/types/api";
import { cn } from "@/lib/utils";

function RestaurantsInner() {
  const params = useSearchParams();
  const router = useRouter();
  const cuisine = params.get("cuisine") || "";
  const search = params.get("q") || "";
  const sort = params.get("sort") || "";
  const isOpen = params.get("isOpen") || "";

  const query = useQuery({
    queryKey: ["restaurants", { cuisine, search, sort, isOpen }],
    queryFn: () =>
      getData<Restaurant[]>("/restaurants", {
        cuisine: cuisine || undefined,
        search: search || undefined,
        sort: sort || undefined,
        isOpen: isOpen || undefined,
        limit: 24,
      }),
  });

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.push(`/restaurants?${next.toString()}`);
  }

  return (
    <CustomerShell>
      <main className="container-kr py-8">
        <PageHeader title="Kitchens on the rim" description="Approved kitchens in Bahawalnagar. Demo listings are labelled as such." />
        <div className="flex flex-wrap gap-2">
          <button
            className={cn("rounded-full px-3 py-2 text-sm", !cuisine ? "bg-night text-white" : "bg-surface ring-1 ring-black/5")}
            onClick={() => setParam("cuisine", "")}
          >
            All
          </button>
          {CUISINES.map((c) => (
            <button
              key={c}
              className={cn("rounded-full px-3 py-2 text-sm", cuisine === c ? "bg-night text-white" : "bg-surface ring-1 ring-black/5")}
              onClick={() => setParam("cuisine", c)}
            >
              {c}
            </button>
          ))}
          <Select className="w-auto" value={sort} onChange={(e) => setParam("sort", e.target.value)}>
            <option value="">Newest</option>
            <option value="rating">Rating</option>
            <option value="prep">Prep time</option>
          </Select>
          <label className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm">
            <input type="checkbox" checked={isOpen === "true"} onChange={(e) => setParam("isOpen", e.target.checked ? "true" : "")} />
            Open now
          </label>
        </div>
        {query.isError && (
          <div className="mt-6">
            <ErrorState message="Could not load restaurants." onRetry={() => query.refetch()} />
          </div>
        )}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {query.isLoading && Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-64" />)}
          {(query.data?.data || []).map((r) => (
            <RestaurantCard key={r._id} restaurant={r} />
          ))}
        </div>
        {!query.isLoading && !query.data?.data?.length && (
          <div className="mt-8">
            <EmptyState title="No restaurants match" description="Try another cuisine or clear filters." />
          </div>
        )}
      </main>
    </CustomerShell>
  );
}

export default function RestaurantsPage() {
  return (
    <Suspense>
      <RestaurantsInner />
    </Suspense>
  );
}
