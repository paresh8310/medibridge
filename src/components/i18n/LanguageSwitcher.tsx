import { Globe2 } from "lucide-react";
import { LOCALES, LOCALE_META, useI18n } from "../../i18n";
import { cn } from "../../lib/utils";

/**
 * A plain <select> on purpose: it is the most familiar control for
 * non-technical users and works with the keyboard and screen readers.
 */
export function LanguageSwitcher({
  className,
  size = "md",
}: {
  className?: string;
  size?: "sm" | "md";
}) {
  const { locale, setLocale, t } = useI18n();

  return (
    <label
      className={cn(
        "relative inline-flex items-center text-slate-600",
        className,
      )}
    >
      <Globe2
        className={cn(
          "pointer-events-none absolute left-3 h-4 w-4 text-brand-600",
          size === "sm" ? "left-2.5 h-3.5 w-3.5" : "left-3",
        )}
        aria-hidden
      />
      <span className="sr-only">{t("common.changeLanguage")}</span>
      <select
        value={locale}
        onChange={(event) => setLocale(event.target.value as typeof locale)}
        aria-label={t("common.changeLanguage")}
        title={t("common.changeLanguage")}
        className={cn(
          "w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white pl-9 pr-3 font-medium text-brand-800 shadow-sm transition-colors hover:border-brand-300 focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/10",
          size === "sm" ? "h-10 pl-8 text-[12.5px]" : "h-10 text-[13px]",
        )}
      >
        {LOCALES.map((item) => (
          <option key={item} value={item} lang={item}>
            {LOCALE_META[item].native}
          </option>
        ))}
      </select>
    </label>
  );
}
