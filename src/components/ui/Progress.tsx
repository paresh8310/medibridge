import { cn } from "../../lib/utils";

export function Progress({
  value,
  tone = "brand",
  className,
  label,
  showValue = false,
}: {
  value: number;
  tone?: "brand" | "accent" | "success";
  className?: string;
  label?: string;
  showValue?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const fill = {
    brand: "bg-brand-500",
    accent: "bg-accent-500",
    success: "bg-emerald-500",
  }[tone];

  return (
    <div className={cn("w-full", className)}>
      {(label || showValue) && (
        <div className="mb-1.5 flex items-center justify-between gap-2 text-[12px]">
          <span className="font-medium text-slate-500">{label}</span>
          {showValue && (
            <span className="font-semibold tabular-nums text-brand-800">
              {Math.round(clamped)}%
            </span>
          )}
        </div>
      )}
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "Upload progress"}
      >
        <div
          className={cn("h-full rounded-full transition-[width] duration-300 ease-out", fill)}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
