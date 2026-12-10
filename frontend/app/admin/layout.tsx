import { DashboardShell } from "@/components/layout/dashboard-shell";

const nav = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/restaurants", label: "Restaurants" },
  { href: "/admin/riders", label: "Riders" },
  { href: "/admin/coupons", label: "Coupons" },
  { href: "/admin/settings", label: "Platform settings" },
  { href: "/admin/notifications", label: "Notifications" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell roles={["ADMIN"]} title="Admin" nav={nav}>
      {children}
    </DashboardShell>
  );
}
