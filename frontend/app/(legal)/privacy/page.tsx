
import { CustomerShell } from "@/components/layout/customer-shell";
export default function PrivacyPage() {
  return (
    <CustomerShell>
      <main className="container-kr max-w-3xl py-12">
        <h1 className="font-display text-3xl font-semibold">Privacy policy</h1>
        <p className="mt-4 text-sm text-ink-2">
          KraveRim stores account details, addresses, and order history to complete deliveries. Passwords are hashed.
          Refresh tokens are stored in HttpOnly cookies. We do not sell personal data. This page is an MVP policy for
          development and should be reviewed by counsel before production.
        </p>
      </main>
    </CustomerShell>
  );
}
