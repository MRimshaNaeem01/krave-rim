"use client";

import { useQuery } from "@tanstack/react-query";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { CustomerShell } from "@/components/layout/customer-shell";
import { RestaurantCard } from "@/components/restaurant-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { getData } from "@/services/api";
import type { Restaurant } from "@/types/api";

function SearchInner() {
  const params = useSearchParams();
  const router = useRouter();
  const q = params.get("q") || "";
  const [value, setValue] = useState(q);
  const query = useQuery({
    queryKey: ["search", q],
    enabled: q.length > 0,
    queryFn: () => getData<Restaurant[]>("/restaurants", { search: q, limit: 24 }),
  });

  return (
    <CustomerShell>
      <main className="container-kr py-8">
        <PageHeader title="Search" description="Find restaurants by name or cuisine." />
        <form
          className="flex max-w-xl gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const next = value.trim();
            router.push(next ? `/search?q=${encodeURIComponent(next)}` : "/search");
          }}
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
            <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Search restaurants or cuisines" className="pl-9" aria-label="Search" />
          </div>
          <Button type="submit" variant="coral">Search</Button>
        </form>

        {q && <p className="mt-4 text-sm text-ink-2">Showing results for <span className="font-medium text-ink">“{q}”</span></p>}

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {query.isLoading && Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-64" />)}
          {(query.data?.data || []).map((r) => (
            <RestaurantCard key={r._id} restaurant={r} />
          ))}
        </div>
        {q && !query.isLoading && !query.data?.data?.length && (
          <div className="mt-8">
            <EmptyState title="No results found" description="Try a different name, cuisine, or spelling." />
          </div>
        )}
        {!q && (
          <div className="mt-8">
            <EmptyState title="Search KraveRim" description="Type a restaurant name or cuisine to see matching kitchens." />
          </div>
        )}
      </main>
    </CustomerShell>
  );
}

export default function SearchPage() {
  return (
    <Suspense>
      <SearchInner />
    </Suspense>
  );
}
