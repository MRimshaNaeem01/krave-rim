
import { CustomerShell } from "@/components/layout/customer-shell";
const faqs = [
  { q: "Where do you deliver?", a: "KraveRim currently delivers in Bahawalnagar, Pakistan." },
  { q: "How do I pay?", a: "Cash on delivery only in this MVP. Online wallets are a later enhancement." },
  { q: "Can I order from two restaurants?", a: "No. One restaurant per checkout. Adding from another kitchen replaces the cart after confirmation." },
  { q: "Is live GPS included?", a: "No. You can follow status updates: placed, confirmed, preparing, ready, out for delivery, delivered." },
];

export default function HelpPage() {
  return (
    <CustomerShell>
      <main className="container-kr max-w-3xl py-12">
        <h1 className="font-display text-3xl font-semibold">Help / FAQ</h1>
        <div className="mt-8 grid gap-4">
          {faqs.map((f) => (
            <div key={f.q} className="rounded-2xl bg-surface p-5">
              <h2 className="font-medium">{f.q}</h2>
              <p className="mt-2 text-sm text-ink-2">{f.a}</p>
            </div>
          ))}
        </div>
      </main>
    </CustomerShell>
  );
}
