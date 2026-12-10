"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { api, getData } from "@/services/api";
import type { NotificationItem } from "@/types/api";

export function NotificationsList() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["notifications"], queryFn: () => getData<NotificationItem[]>("/notifications") });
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
  const items = q.data?.data || [];
  const hasUnread = items.some((n) => !n.isRead);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-[26px] font-semibold">Notifications</h1>
        <Button variant="outline" size="sm" disabled={!hasUnread || readAll.isPending} onClick={() => readAll.mutate()}>
          Mark all read
        </Button>
      </div>
      <div className="mt-4 grid gap-3">
        {items.map((n) => (
          <Card key={n._id} className={!n.isRead ? "border-brand/40 bg-peach/20" : undefined}>
            <CardBody>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{n.title}</p>
                  <p className="mt-0.5 text-sm text-ink-2">{n.message}</p>
                  <p className="mt-2 text-[11px] uppercase tracking-wide text-ink-3">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
                {!n.isRead && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-coral" aria-label="Unread" />}
              </div>
              {!n.isRead && (
                <Button size="sm" variant="ghost" className="mt-2" disabled={markRead.isPending} onClick={() => markRead.mutate(n._id)}>
                  Mark read
                </Button>
              )}
            </CardBody>
          </Card>
        ))}
        {!q.isLoading && !items.length && <p className="text-sm text-ink-2">No notifications yet.</p>}
      </div>
    </div>
  );
}
