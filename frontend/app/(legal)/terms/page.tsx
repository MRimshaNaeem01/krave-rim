
import { CustomerShell } from "@/components/layout/customer-shell";
export default function TermsPage() {
  return (
    <CustomerShell>
      <main className="container-kr max-w-3xl py-12">
        <h1 className="font-display text-3xl font-semibold">Terms and conditions</h1>
        <p className="mt-4 text-sm text-ink-2">
          By using KraveRim you agree to place COD orders only from approved restaurants, provide accurate delivery
          information, and accept that restaurants may reject orders they cannot fulfil. Platform commissions and
          delivery fees are configured by admin. Demo accounts are for development only.
        </p>
      </main>
    </CustomerShell>
  );
}
