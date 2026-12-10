import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { CustomerBottomNav } from "@/components/navigation/customer-bottom-nav";

export function CustomerShell({ children, footer = true }: { children: React.ReactNode; footer?: boolean }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <div className="flex-1">{children}</div>
      {footer && <SiteFooter />}
      <CustomerBottomNav />
    </div>
  );
}
