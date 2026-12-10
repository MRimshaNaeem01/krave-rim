"use client";
import { CustomerShell } from "@/components/layout/customer-shell";

import { useQuery } from "@tanstack/react-query";
import { getData } from "@/services/api";
import type { PublicSettings } from "@/types/api";

export default function ContactPage() {
  const settings = useQuery({
    queryKey: ["settings-public"],
    queryFn: () => getData<PublicSettings>("/settings/public"),
  });
  const s = settings.data?.data;
  return (
    <CustomerShell>
      <main className="container-kr max-w-3xl py-12">
        <h1 className="font-display text-3xl font-semibold">Contact</h1>
        <p className="mt-4 text-ink-2">Support for Bahawalnagar deliveries.</p>
        <div className="mt-6 rounded-2xl bg-surface p-6 text-sm">
          <p>Phone: {s?.supportPhone || "—"}</p>
          <p className="mt-2">Email: {s?.supportEmail || "—"}</p>
        </div>
      </main>
    </CustomerShell>
  );
}
