import { DashboardShell } from "@/components/layout/dashboard-shell";

const nav = [
  { href: "/account", label: "Overview" },
  { href: "/account/profile", label: "Profile" },
  { href: "/account/addresses", label: "Saved addresses" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/favourites", label: "Favourites" },
  { href: "/account/reviews", label: "My reviews" },
  { href: "/account/notifications", label: "Notifications" },
  { href: "/account/help", label: "Help & support" },
];

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell roles={["CUSTOMER"]} title="My account" nav={nav}>
      {children}
    </DashboardShell>
  );
}
