import {
  forwardRef,
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { Eye, EyeOff, MessageCircleWarning } from "lucide-react";
import { cn } from "../../lib/utils";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leadingIcon?: ReactNode;
  trailing?: ReactNode;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    hint,
    error,
    leadingIcon,
    trailing,
    className,
    containerClassName,
    id,
    type = "text",
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === "password";
  const resolvedType = isPassword && revealed ? "text" : type;

  return (
    <div className={cn("w-full", containerClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-[13px] font-medium text-brand-800"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {leadingIcon && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
            {leadingIcon}
          </span>
        )}
        <input
          id={inputId}
          ref={ref}
          type={resolvedType}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          className={cn(
            "h-11 w-full rounded-xl border border-slate-300 bg-white text-sm text-slate-700 placeholder:text-slate-400 transition-colors",
            "focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10",
            "disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400",
            leadingIcon ? "pl-10.5" : "pl-3.5",
            isPassword || trailing ? "pr-11" : "pr-3.5",
            error && "border-rose-300 focus:border-rose-400 focus:ring-rose-500/10",
            className,
          )}
          {...props}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            aria-label={revealed ? "Hide password" : "Show password"}
          >
            {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        ) : (
          trailing && (
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
              {trailing}
            </span>
          )
        )}
      </div>
      {error ? (
        <p
          id={`${inputId}-error`}
          className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-rose-600"
        >
          <MessageCircleWarning className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${inputId}-hint`} className="mt-1.5 text-[12px] leading-snug text-slate-500">
            {hint}
          </p>
        )
      )}
    </div>
  );
});
