import { APP_NAME, CITY } from "@/constants/brand";
import { CustomerShell } from "@/components/layout/customer-shell";

export default function AboutPage() {
  return (
    <CustomerShell>
      <main className="container-kr max-w-3xl py-12">
        <h1 className="font-display text-3xl font-semibold">About {APP_NAME}</h1>
        <p className="mt-4 text-ink-2">
          {APP_NAME} is a food delivery platform for {CITY}, Pakistan. We connect customers with restaurants and local
          riders. The first release uses cash on delivery and manual rider assignment by admin.
        </p>
        <p className="mt-4 text-ink-2">
          Restaurants shown in development may be fictional seed data and are labelled as demo kitchens. They are not
          claimed as real business partners.
        </p>
      </main>
    </CustomerShell>
  );
}
