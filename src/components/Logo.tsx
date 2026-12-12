import { Link } from "react-router-dom";
import { cn } from "../lib/utils";

export function Logo({
  dark = false,
  className,
  to = "/",
  showTag = true,
}: {
  dark?: boolean;
  className?: string;
  to?: string;
  showTag?: boolean;
}) {
  return (
    <Link
      to={to}
      className={cn("group inline-flex items-center gap-2.5", className)}
      aria-label="MediBridge AI home"
    >
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-[11px] shadow-sm",
          dark ? "bg-white/10 ring-1 ring-white/15" : "bg-brand-800",
        )}
      >
        <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden>
          <path
            d="M8 18h4l2-5 3 9 2.5-4H24"
            fill="none"
            stroke="#2dd4bf"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M16 6v6M13 9h6"
            fill="none"
            stroke="white"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "text-[17px] font-semibold tracking-tight",
            dark ? "text-white" : "text-brand-800",
          )}
        >
          MediBridge
          <span className={cn("ml-1 text-[13px] font-bold", dark ? "text-accent-300" : "text-accent-600")}>
            AI
          </span>
        </span>
        {showTag && (
          <span
            className={cn(
              "mt-1 text-[9px] font-semibold uppercase tracking-[0.16em]",
              dark ? "text-white/50" : "text-slate-400",
            )}
          >
            Medical Record Platform
          </span>
        )}
      </span>
    </Link>
  );
}
