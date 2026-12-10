import { DashboardShell } from "@/components/layout/dashboard-shell";

const nav = [
  { href: "/account", label: "Overview" },
  { href: "/account/profile", label: "Profile" },
  { href: "/account/addresses", label: "Addresses" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/favourites", label: "Favourites" },
  { href: "/account/reviews", label: "Reviews" },
  { href: "/account/notifications", label: "Notifications" },
  { href: "/account/help", label: "Help" },
];

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell roles={["CUSTOMER"]} title="Customer" nav={nav}>
      {children}
    </DashboardShell>
  );
}
