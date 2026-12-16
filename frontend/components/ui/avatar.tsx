import { cn } from "@/lib/utils";

function initials(name?: string) {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || parts[0]?.[1] || "")).toUpperCase() || "U";
}

export function Avatar({
  name,
  src,
  size = "md",
  className,
}: {
  name?: string;
  src?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizeCls = size === "sm" ? "h-8 w-8 text-[11px]" : size === "lg" ? "h-11 w-11 text-sm" : "h-9 w-9 text-xs";
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name || "Profile"}
        className={cn("rounded-full object-cover ring-2 ring-white", sizeCls, className)}
      />
    );
  }
  return (
    <span
      aria-label={name || "Profile"}
      className={cn(
        "grid place-items-center rounded-full bg-lilac-soft font-bold text-plum ring-2 ring-white",
        sizeCls,
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
