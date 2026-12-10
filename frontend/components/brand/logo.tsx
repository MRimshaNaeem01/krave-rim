import { cn } from "@/lib/utils";

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden className="shrink-0">
        <circle cx="18" cy="18" r="17" fill="#2A182C" />
        <circle cx="18" cy="18" r="12.5" fill="none" stroke="#F28B52" strokeWidth="2.2" />
        <circle cx="18" cy="18" r="7" fill="#F28B52" />
        <circle cx="18" cy="18" r="3" fill="#FFF6EE" />
      </svg>
      <span className={cn("font-display text-[18px] font-bold tracking-tight", light ? "text-white" : "text-ink")}>
        Krave<span className="text-coral">Rim</span>
      </span>
    </span>
  );
}
