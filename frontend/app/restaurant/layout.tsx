import { DashboardShell } from "@/components/layout/dashboard-shell";

const nav = [
  { href: "/restaurant", label: "Overview" },
  { href: "/restaurant/orders", label: "Orders" },
  { href: "/restaurant/menu", label: "Menu & categories" },
  { href: "/restaurant/profile", label: "Restaurant profile" },
  { href: "/restaurant/earnings", label: "Earnings" },
  { href: "/restaurant/notifications", label: "Notifications" },
];

export default function RestaurantLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell roles={["RESTAURANT"]} title="Restaurant" nav={nav}>
      {children}
    </DashboardShell>
  );
}
