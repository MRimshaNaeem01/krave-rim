import Link from "next/link";
import { MessageCircle, Package, Shield, UtensilsCrossed } from "lucide-react";
import { Card, CardBody } from "@/components/ui/card";

const items = [
  { icon: Package, title: "Order help", desc: "For an active or recent order, open the order and use the order chat/support option.", href: "/account/orders" },
  { icon: UtensilsCrossed, title: "Browse restaurants", desc: "Find kitchens, view menus, and place a new order.", href: "/restaurants" },
  { icon: MessageCircle, title: "Contact page", desc: "Send a general message from the contact page.", href: "/contact" },
  { icon: Shield, title: "Privacy & terms", desc: "Read how KraveRim handles your information and platform rules.", href: "/privacy" },
];

export default function HelpPage() {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-coral">Support</p>
      <h1 className="font-display text-[28px] font-semibold">Help & support</h1>
      <p className="mt-1 max-w-2xl text-sm text-ink-2">Need help with an order or your account? Start here. For order-specific issues, the fastest path is the chat on the order details page.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <Link key={item.title} href={item.href}>
            <Card className="h-full transition hover:border-brand/20 hover:bg-lilac-soft/20">
              <CardBody className="flex gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-lilac-soft text-plum"><item.icon className="h-5 w-5" /></div>
                <div>
                  <p className="font-semibold text-ink">{item.title}</p>
                  <p className="mt-1 text-sm text-ink-2">{item.desc}</p>
                </div>
              </CardBody>
            </Card>
          </Link>
        ))}
      </div>
      <div className="mt-6 rounded-[18px] border border-line bg-canvas/60 p-5">
        <h2 className="font-semibold text-ink">Common questions</h2>
        <dl className="mt-3 space-y-3 text-sm">
          <div><dt className="font-medium text-ink">Can I order from multiple restaurants?</dt><dd className="mt-0.5 text-ink-2">No. Each order is from one restaurant so the kitchen and rider can handle it properly.</dd></div>
          <div><dt className="font-medium text-ink">How do I pay?</dt><dd className="mt-0.5 text-ink-2">KraveRim currently supports cash on delivery.</dd></div>
          <div><dt className="font-medium text-ink">How is the total calculated?</dt><dd className="mt-0.5 text-ink-2">The server confirms item prices, delivery fee, discounts, and the final total at checkout.</dd></div>
        </dl>
      </div>
    </div>
  );
}
