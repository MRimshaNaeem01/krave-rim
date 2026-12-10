import { Logo } from "@/components/brand/logo";
import { CustomerShell } from "@/components/layout/customer-shell";

export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <CustomerShell footer={false}>
      <main className="flex justify-center px-4 py-8 md:py-12">
        <div className="w-full max-w-[380px] rounded-[24px] bg-surface p-5 shadow-[0_16px_40px_rgba(42,24,44,0.08)] ring-1 ring-black/5 sm:p-6">
          <Logo />
          <h1 className="mt-5 font-display text-[26px] font-semibold leading-tight">{title}</h1>
          {subtitle && <p className="mt-1.5 text-[13px] text-ink-2">{subtitle}</p>}
          <div className="mt-5">{children}</div>
        </div>
      </main>
    </CustomerShell>
  );
}
