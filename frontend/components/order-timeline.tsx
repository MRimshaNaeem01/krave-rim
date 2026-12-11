import { Check } from "lucide-react";
import { ORDER_STEPS } from "@/constants/brand";
import { cn } from "@/lib/utils";
import type { Order } from "@/types/api";

export function OrderTimeline({ order }: { order: Order }) {
  if (order.orderStatus === "CANCELLED" || order.orderStatus === "REJECTED") {
    return (
      <div className="rounded-[16px] border border-danger/20 bg-[#FDECEC] p-4 text-sm text-danger">
        Order {order.orderStatus.toLowerCase()}
        {order.rejectionReason || order.cancellationReason ? `: ${order.rejectionReason || order.cancellationReason}` : ""}
      </div>
    );
  }
  const idx = ORDER_STEPS.findIndex((s) => s.key === order.orderStatus);
  const rider = order.riderId && typeof order.riderId === "object" ? order.riderId : null;
  const riderName = rider?.fullName || "Rider";
  const displayNote = (note?: string) =>
    note ? note.replace(/^Rider assigned:\s*[0-9a-f]{24}$/i, `Rider assigned: ${riderName}`) : "";
  return (
    <ol className="grid gap-0">
      {ORDER_STEPS.map((step, i) => {
        const done = i <= idx;
        return (
          <li key={step.key} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "grid h-7 w-7 place-items-center rounded-full text-white",
                  done ? "bg-plum" : "bg-line text-ink-3",
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              {i < ORDER_STEPS.length - 1 && <span className={cn("w-px flex-1 min-h-6", done ? "bg-plum" : "bg-line")} />}
            </div>
            <div className="pb-5">
              <p className={cn("text-sm", done ? "font-medium text-ink" : "text-ink-3")}>{step.label}</p>
              {order.events
                ?.filter((e) => e.newStatus === step.key)
                .map((e) => (
                  <p key={e._id} className="text-xs text-ink-2">
                    {new Date(e.createdAt).toLocaleString()} {e.note ? `· ${displayNote(e.note)}` : ""}
                  </p>
                ))}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
