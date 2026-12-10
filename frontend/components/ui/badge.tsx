import { cn } from "@/lib/utils";

const styles: Record<string, string> = {
  default: "bg-lilac-soft text-brand",
  mint: "bg-mint text-mint-deep",
  open: "bg-[#E8F6EF] text-ok",
  closed: "bg-[#FDECEC] text-danger",
  pending: "bg-[#FFF6E5] text-warn",
  success: "bg-[#E8F6EF] text-ok",
  danger: "bg-[#FDECEC] text-danger",
  lilac: "bg-lilac-soft text-plum",
  coral: "bg-peach text-orange",
};

export function Badge({
  children,
  tone = "default",
  className,
}: {
  children: React.ReactNode;
  tone?: keyof typeof styles;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold", styles[tone], className)}>
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "DELIVERED" || status === "APPROVED" || status === "CONFIRMED"
      ? "success"
      : status === "CANCELLED" || status === "REJECTED" || status === "SUSPENDED"
        ? "danger"
        : status === "PENDING"
          ? "pending"
          : "lilac";
  return <Badge tone={tone}>{status.replaceAll("_", " ")}</Badge>;
}
