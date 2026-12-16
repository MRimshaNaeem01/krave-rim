import { ButtonHTMLAttributes, forwardRef } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold text-[14px] leading-none transition duration-200 disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 focus-visible:ring-offset-2 active:scale-[0.99]",
  {
    variants: {
      variant: {
        primary: "bg-night text-white hover:bg-[#3d2440] shadow-[0_8px_20px_rgba(42,24,44,0.22)]",
        secondary: "bg-surface text-brand border border-line hover:bg-lilac-soft",
        mint: "bg-mint text-mint-deep hover:brightness-[0.98]",
        outline: "border border-line bg-surface text-ink hover:border-brand/30 hover:bg-lilac-soft/50",
        ghost: "text-brand hover:bg-lilac-soft",
        coral: "bg-coral text-white hover:bg-orange shadow-[0_8px_18px_rgba(242,139,82,0.25)]",
        danger: "bg-danger text-white hover:brightness-95",
      },
      size: {
        sm: "h-9 px-3.5 text-[13px]",
        md: "h-11 px-5",
        lg: "h-12 px-6 text-[15px]",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, children, disabled, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" aria-hidden />
      )}
      {children}
    </button>
  ),
);
Button.displayName = "Button";

export { buttonVariants };
