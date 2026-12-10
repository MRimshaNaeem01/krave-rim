import type { Role } from "@/types/api";

export function orderHref(role: Role | undefined, orderId: string) {
  switch (role) {
    case "RESTAURANT":
      return `/restaurant/orders/${orderId}`;
    case "RIDER":
      return `/rider/deliveries/${orderId}`;
    case "ADMIN":
      return `/admin/orders/${orderId}`;
    default:
      return `/account/orders/${orderId}`;
  }
}

export function timeAgo(iso: string) {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const mins = Math.floor(Math.max(0, Date.now() - then) / 60_000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}
