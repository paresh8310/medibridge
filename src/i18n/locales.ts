export const LOCALES = ["en", "hi", "kn"] as const;

export type Locale = (typeof LOCALES)[number];

export const LOCALE_STORAGE_KEY = "medibridge.locale";

export interface LocaleMeta {
  /** Native script name, shown in the language switcher. */
  native: string;
  /** English name, used for the accessible label. */
  english: string;
  /** Intl locale used for dates and numbers. */
  intl: string;
  /** Two-letter badge shown in compact switchers. */
  badge: string;
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  en: { native: "English", english: "English", intl: "en-IN", badge: "EN" },
  hi: { native: "हिन्दी", english: "Hindi", intl: "hi-IN", badge: "हि" },
  kn: { native: "ಕನ್ನಡ", english: "Kannada", intl: "kn-IN", badge: "ಕ" },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Browser language on first visit; the Indian scripts fall through to English. */
export function detectLocale(): Locale {
  if (typeof navigator === "undefined") return "en";
  const language = navigator.language?.toLowerCase() ?? "";
  if (language.startsWith("hi")) return "hi";
  if (language.startsWith("kn")) return "kn";
  return "en";
}

export function readStoredLocale(): Locale {
  if (typeof window === "undefined") return "en";
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isLocale(stored)) return stored;
  } catch {
    /* storage can be blocked; fall through to detection */
  }
  return detectLocale();
}
