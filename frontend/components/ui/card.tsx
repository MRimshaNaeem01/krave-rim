import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-[16px] border border-line bg-surface shadow-[var(--shadow)]", className)}
      {...props}
    />
  );
}

export function CardBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5", className)} {...props} />;
}

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
}) {
  return (
    <Card>
      <CardBody>
        <p className="text-[12px] font-medium uppercase tracking-wide text-ink-3">{label}</p>
        <p className="mt-2 font-display text-[22px] font-semibold tabular text-ink">{value}</p>
        {hint && <p className="mt-1 text-xs text-ink-2">{hint}</p>}
      </CardBody>
    </Card>
  );
}
