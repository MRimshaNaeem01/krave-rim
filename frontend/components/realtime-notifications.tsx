"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import toast from "react-hot-toast";
import { io } from "socket.io-client";
import { useAuthStore } from "@/store/auth-store";
import { orderHref } from "@/lib/notifications";
import type { ChatMessage, NotificationItem } from "@/types/api";

const socketUrl = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1").replace(/\/api\/v1\/?$/, "");

export function RealtimeNotifications() {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const hydrated = useAuthStore((s) => s.hydrated);
  const qc = useQueryClient();
  const router = useRouter();

  useEffect(() => {
    if (!hydrated || !user || !accessToken) return;

    const socket = io(socketUrl, {
      auth: { token: accessToken },
      transports: ["websocket", "polling"],
      withCredentials: true,
    });

    socket.on("notification", (n: NotificationItem) => {
      toast(
        (t) => (
          <div className="flex flex-col">
            <p className="font-semibold">{n.title}</p>
            <p className="mt-0.5 text-xs text-white/75">{n.message}</p>
            {n.relatedOrderId && (
              <button
                className="mt-2 self-start text-xs font-semibold text-coral"
                onClick={() => {
                  toast.dismiss(t.id);
                  router.push(orderHref(user.role, String(n.relatedOrderId)));
                }}
              >
                View order
              </button>
            )}
          </div>
        ),
        { duration: 6000 },
      );
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["notifications-unread"] });
    });

    socket.on("notifications:unread", () => {
      qc.invalidateQueries({ queryKey: ["notifications-unread"] });
    });

    socket.on("chat:message", (m: ChatMessage) => {
      qc.invalidateQueries({ queryKey: ["chat", String(m.orderId)] });
    });

    return () => {
      socket.disconnect();
    };
  }, [hydrated, user, accessToken, qc, router]);

  return null;
}
