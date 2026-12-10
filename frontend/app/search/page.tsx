"use client";

import { useQuery } from "@tanstack/react-query";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CustomerShell } from "@/components/layout/customer-shell";
import { RestaurantCard } from "@/components/restaurant-card";
import { EmptyState, Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { getData } from "@/services/api";
import type { Restaurant } from "@/types/api";

function SearchInner() {
  const params = useSearchParams();
  const q = params.get("q") || "";
  const query = useQuery({
    queryKey: ["search", q],
    enabled: q.length > 0,
    queryFn: () => getData<Restaurant[]>("/restaurants", { search: q, limit: 24 }),
  });
  return (
    <CustomerShell>
      <main className="container-kr py-8">
        <PageHeader title="Search" description={q ? `Results for “${q}”` : "Type a restaurant or dish in the header."} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {query.isLoading && Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-64" />)}
          {(query.data?.data || []).map((r) => (
            <RestaurantCard key={r._id} restaurant={r} />
          ))}
        </div>
        {q && !query.isLoading && !query.data?.data?.length && (
          <div className="mt-8">
            <EmptyState title="No matches" description="Try a restaurant name, cuisine, or dish." />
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
