import { ButtonHTMLAttributes, forwardRef } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold text-[14px] leading-none transition duration-200 disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2",
  {
    variants: {
      variant: {
        primary: "bg-night text-white hover:bg-[#3d2440] shadow-[0_8px_20px_rgba(42,24,44,0.28)]",
        secondary: "bg-surface text-brand border border-line hover:bg-lilac-soft",
        mint: "bg-mint text-mint-deep hover:brightness-95",
        outline: "border border-line bg-surface text-ink hover:border-brand/30 hover:bg-lilac-soft/60",
        ghost: "text-brand hover:bg-lilac-soft",
        coral: "bg-coral text-white hover:bg-orange",
        danger: "bg-danger text-white hover:brightness-95",
      },
      size: {
        sm: "h-9 px-3",
        md: "h-11 px-5",
        lg: "h-12 px-6 text-[15px]",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>
>(({ className, variant, size, ...props }, ref) => (
  <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
));
Button.displayName = "Button";

export { buttonVariants };
