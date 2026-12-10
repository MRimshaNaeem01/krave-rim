"use client";

import { useAuthStore } from "@/store/auth-store";
import type { Role } from "@/types/api";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

export function AuthGuard({ children, roles }: { children: React.ReactNode; roles?: Role[] }) {
  const { user, hydrated, accessToken } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!hydrated) return;
    if (!user || !accessToken) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (roles && !roles.includes(user.role)) {
      router.replace("/");
    }
  }, [hydrated, user, accessToken, roles, router, pathname]);

  if (!hydrated || !user) {
    return <div className="p-10 text-sm text-ink-2">Loading…</div>;
  }
  if (roles && !roles.includes(user.role)) return null;
  return <>{children}</>;
}
