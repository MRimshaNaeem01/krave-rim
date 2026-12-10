import { DashboardShell } from "@/components/layout/dashboard-shell";

const nav = [
  { href: "/rider", label: "Dashboard" },
  { href: "/rider/deliveries", label: "Deliveries" },
  { href: "/rider/earnings", label: "Earnings" },
  { href: "/rider/notifications", label: "Notifications" },
];

export default function RiderLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell roles={["RIDER"]} title="Rider" nav={nav}>
      {children}
    </DashboardShell>
  );
}
