"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { api, getData } from "@/services/api";
import type { NotificationItem } from "@/types/api";

export default function NotificationsPage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["notifications"], queryFn: () => getData<NotificationItem[]>("/notifications") });
  const readAll = useMutation({
    mutationFn: () => api.patch("/notifications/read-all"),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-[26px] font-semibold">Notifications</h1>
        <Button variant="outline" size="sm" onClick={() => readAll.mutate()}>
          Mark all read
        </Button>
      </div>
      <div className="mt-4 grid gap-3">
        {(q.data?.data || []).map((n) => (
          <Card key={n._id}>
            <CardBody>
              <p className="font-medium">{n.title}</p>
              <p className="text-sm text-ink-2">{n.message}</p>
              {!n.isRead && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="mt-2"
                  onClick={async () => {
                    await api.patch(`/notifications/${n._id}/read`);
                    qc.invalidateQueries({ queryKey: ["notifications"] });
                  }}
                >
                  Mark read
                </Button>
              )}
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}
