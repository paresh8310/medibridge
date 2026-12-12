import type { LucideIcon } from "lucide-react";
import { Card } from "./Card";
import { cn } from "../../lib/utils";

const tones = {
  navy: "bg-gradient-to-br from-brand-600 to-brand-900 text-white ring-brand-900/10",
  blue: "bg-gradient-to-br from-brand-400 to-brand-600 text-white ring-brand-600/20",
  cyan: "bg-gradient-to-br from-accent-300 to-accent-600 text-white ring-accent-600/20",
  amber: "bg-gradient-to-br from-amber-300 to-amber-500 text-amber-900 ring-amber-600/20",
};

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  tone = "navy",
  action,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  hint?: string;
  tone?: keyof typeof tones;
  action?: React.ReactNode;
}) {
  return (
    <Card className="hover-lift p-5 hover:border-brand-200">
      <div className="flex items-start justify-between gap-3">
        <div
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-xl ring-1 ring-inset",
            tones[tone],
          )}
        >
          <Icon className="h-5 w-5" aria-hidden />
        </div>
        {action}
      </div>
      <p className="mt-4 text-[26px] font-semibold leading-none tracking-tight text-brand-800">
        {value}
      </p>
      <p className="mt-2 text-[13px] font-medium text-slate-600">{label}</p>
      {hint && <p className="mt-1 text-[12px] text-slate-400">{hint}</p>}
    </Card>
  );
}
