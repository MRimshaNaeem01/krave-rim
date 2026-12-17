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
      <main className="px-4 py-10 md:py-14">
        <div className="mx-auto w-full max-w-[560px]">
          <Logo />
          <div className="mt-8 border-b border-line pb-6">
            <h1 className="font-display text-[32px] font-semibold leading-tight text-ink sm:text-[38px]">{title}</h1>
            {subtitle && <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-ink-2">{subtitle}</p>}
          </div>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </CustomerShell>
  );
}
