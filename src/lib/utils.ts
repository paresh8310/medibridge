export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

/**
 * The I18n provider updates this when the interface language changes, so the
 * existing date helpers render month names in the selected language.
 */
let activeIntlLocale = "en-IN";

export function setDateLocale(intlLocale: string) {
  activeIntlLocale = intlLocale;
}

export function getDateLocale() {
  return activeIntlLocale;
}

export function formatDate(iso: string, options?: Intl.DateTimeFormatOptions) {
  return new Date(iso).toLocaleDateString(activeIntlLocale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  });
}

export function formatLongDate(iso: string) {
  return new Date(iso).toLocaleDateString(activeIntlLocale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(activeIntlLocale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatWeekday(iso: string) {
  return new Date(iso).toLocaleDateString(activeIntlLocale, { weekday: "short" });
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function formatFileSize(kb: number) {
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${kb} KB`;
}
