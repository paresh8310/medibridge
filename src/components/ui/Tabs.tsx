import type { LucideIcon } from "lucide-react";
import { cn } from "../../lib/utils";

export interface TabItem {
  value: string;
  label: string;
  icon?: LucideIcon;
}

export function Tabs({
  items,
  value,
  onChange,
  className,
  ariaLabel = "Sections",
}: {
  items: TabItem[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-1",
        className,
      )}
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors",
              active
                ? "bg-white text-brand-800 shadow-sm ring-1 ring-slate-200"
                : "text-slate-500 hover:text-brand-700",
            )}
          >
            {Icon && (
              <Icon
                className={cn("h-4 w-4", active ? "text-brand-500" : "text-slate-400")}
                aria-hidden
              />
            )}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
