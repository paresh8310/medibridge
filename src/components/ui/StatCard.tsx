import type { LucideIcon } from "lucide-react";
import { Card } from "./Card";
import { cn } from "../../lib/utils";

const tones = {
  navy: "bg-brand-50 text-brand-700 ring-brand-100",
  blue: "bg-brand-500/10 text-brand-600 ring-brand-500/15",
  cyan: "bg-accent-50 text-accent-600 ring-accent-500/20",
  amber: "bg-amber-50 text-amber-600 ring-amber-500/20",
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
    <Card className="p-5">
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
