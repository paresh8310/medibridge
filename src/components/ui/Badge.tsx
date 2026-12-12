import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

type Tone = "navy" | "blue" | "cyan" | "green" | "amber" | "rose" | "slate" | "outline";

const tones: Record<Tone, string> = {
  navy: "bg-brand-50 text-brand-800 ring-brand-100",
  blue: "bg-brand-500/10 text-brand-700 ring-brand-500/15",
  cyan: "bg-accent-50 text-accent-700 ring-accent-500/20",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-500/15",
  amber: "bg-amber-50 text-amber-700 ring-amber-500/20",
  rose: "bg-rose-50 text-rose-700 ring-rose-500/15",
  slate: "bg-slate-100 text-slate-600 ring-slate-200",
  outline: "border border-slate-200 bg-white text-slate-600",
};

export function Badge({
  children,
  tone = "slate",
  className,
  withDot = false,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
  withDot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
        tones[tone],
        className,
      )}
    >
      {withDot && (
        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden />
      )}
      {children}
    </span>
  );
}
