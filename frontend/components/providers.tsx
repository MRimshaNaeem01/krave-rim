"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { Toaster } from "react-hot-toast";
import { PwaRegister } from "@/components/pwa-register";
import { HydrateStores } from "@/components/hydrate-stores";
import { RealtimeNotifications } from "@/components/realtime-notifications";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 20_000 } },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <HydrateStores />
      <RealtimeNotifications />
      {children}
      <Toaster
        position="top-right"
        toastOptions={{
          style: { borderRadius: 12, background: "#302631", color: "#fff", fontSize: 14 },
        }}
      />
      <PwaRegister />
    </QueryClientProvider>
  );
}
