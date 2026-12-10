"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { orderHref, timeAgo } from "@/lib/notifications";
import { api, getData } from "@/services/api";
import { useAuthStore } from "@/store/auth-store";
import type { NotificationItem } from "@/types/api";

export function NotificationBell({ href, className }: { href: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const qc = useQueryClient();
  const role = useAuthStore((s) => s.user?.role);

  const unread = useQuery({
    queryKey: ["notifications-unread"],
    queryFn: () => getData<{ count: number }>("/notifications/unread-count"),
    refetchInterval: 60_000,
  });
  const count = unread.data?.data?.count ?? 0;

  const list = useQuery({
    queryKey: ["notifications"],
    queryFn: () => getData<NotificationItem[]>("/notifications"),
    enabled: open,
  });
  const all = list.data?.data || [];
  const items = all.slice(0, 6);
  const hasUnread = all.some((n) => !n.isRead);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["notifications"] });
    qc.invalidateQueries({ queryKey: ["notifications-unread"] });
  };
  const markRead = useMutation({
    mutationFn: (id: string) => api.patch(`/notifications/${id}/read`),
    onSuccess: refresh,
  });
  const readAll = useMutation({
    mutationFn: () => api.patch("/notifications/read-all"),
    onSuccess: refresh,
  });

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={count ? `Notifications (${count} unread)` : "Notifications"}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn("relative rounded-full p-2 hover:bg-peach", className)}
      >
        <Bell className="h-5 w-5" />
        {count > 0 && (
          <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-coral px-1 text-[9px] font-bold text-white">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-[16px] border border-line bg-surface text-left shadow-[var(--shadow)]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
            <p className="font-display text-sm font-semibold">Notifications</p>
            {hasUnread && (
              <button
                type="button"
                disabled={readAll.isPending}
                onClick={() => readAll.mutate()}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-plum hover:underline disabled:opacity-50"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[22rem] overflow-y-auto">
            {list.isLoading && <p className="px-4 py-6 text-center text-xs text-ink-3">Loading…</p>}
            {!list.isLoading && !items.length && (
              <p className="px-4 py-6 text-center text-xs text-ink-3">No notifications yet.</p>
            )}
            {items.map((n) => {
              const target = n.relatedOrderId ? orderHref(role, String(n.relatedOrderId)) : null;
              const onSelect = () => {
                if (!n.isRead) markRead.mutate(n._id);
                setOpen(false);
                if (target) router.push(target);
              };
              const body = (
                <>
                  <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.isRead ? "bg-line" : "bg-coral")} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span
                        className={cn(
                          "truncate text-sm",
                          n.isRead ? "text-ink-2" : "font-semibold text-ink",
                        )}
                      >
                        {n.title}
                      </span>
                      <span className="shrink-0 text-[10px] text-ink-3">{timeAgo(n.createdAt)}</span>
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-xs text-ink-2">{n.message}</span>
                  </span>
                </>
              );
              const rowClass = cn(
                "flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-cream",
                !n.isRead && "bg-peach/20",
              );
              return target ? (
                <Link key={n._id} href={target} onClick={onSelect} className={rowClass}>
                  {body}
                </Link>
              ) : (
                <button key={n._id} type="button" onClick={onSelect} className={rowClass}>
                  {body}
                </button>
              );
            })}
          </div>

          <Link
            href={href}
            onClick={() => setOpen(false)}
            className="block border-t border-line px-4 py-3 text-center text-xs font-semibold text-plum hover:bg-cream"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
