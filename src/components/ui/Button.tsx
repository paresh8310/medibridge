import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

type Variant =
  | "primary"
  | "secondary"
  | "accent"
  | "outline"
  | "ghost"
  | "danger"
  | "dangerSoft"
  | "lightOutline";
type Size = "sm" | "md" | "lg" | "icon";

const base =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-medium transition-[background-color,background-image,border-color,color,box-shadow,transform] duration-200 ease-out hover:-translate-y-px active:translate-y-0 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-55";

const variants: Record<Variant, string> = {
  primary:
    "bg-gradient-to-b from-brand-600 to-brand-800 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_10px_24px_-14px_rgba(49,46,129,0.7)] hover:from-brand-500 hover:to-brand-700",
  secondary:
    "bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-[0_10px_24px_-16px_rgba(99,102,241,0.9)] hover:from-brand-400 hover:to-brand-500",
  accent:
    "bg-gradient-to-b from-accent-300 to-accent-500 text-brand-900 shadow-[0_10px_24px_-16px_rgba(20,184,166,0.9)] hover:from-accent-200 hover:to-accent-400",
  outline:
    "border border-slate-300 bg-white text-brand-800 hover:border-brand-300 hover:bg-brand-50",
  ghost: "text-slate-600 hover:bg-slate-100 hover:text-brand-800",
  danger: "bg-rose-600 text-white shadow-sm hover:bg-rose-700",
  dangerSoft:
    "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
  lightOutline:
    "border border-white/25 bg-white/5 text-white hover:border-white/40 hover:bg-white/10",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-[13px]",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-[15px]",
  icon: "h-10 w-10",
};

export function buttonStyles({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: Variant;
  size?: Size;
  className?: string;
} = {}) {
  return cn(base, variants[variant], sizes[size], className);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", className, type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={buttonStyles({ variant, size, className })}
      {...props}
    />
  );
});
