import {
  Droplets,
  FileText,
  FolderOpen,
  ScanLine,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import type { DocumentCategory } from "./types";
import type { TranslationKey } from "../i18n";

/** Maps a document category to its translated label key. */
export function categoryLabelKey(category: DocumentCategory): TranslationKey {
  return `categories.${category}` as TranslationKey;
}

export const categoryMeta: Record<
  DocumentCategory,
  { icon: LucideIcon; tint: string; accent: string }
> = {
  Prescriptions: {
    icon: FileText,
    tint: "bg-rose-50 text-rose-600 ring-rose-100",
    accent: "bg-rose-500",
  },
  "Blood Reports": {
    icon: Droplets,
    tint: "bg-red-50 text-red-600 ring-red-100",
    accent: "bg-red-500",
  },
  "Scan Reports": {
    icon: ScanLine,
    tint: "bg-brand-50 text-brand-600 ring-brand-100",
    accent: "bg-brand-500",
  },
  "Diagnosis Reports": {
    icon: Stethoscope,
    tint: "bg-accent-50 text-accent-600 ring-accent-100",
    accent: "bg-accent-500",
  },
  "Other Documents": {
    icon: FolderOpen,
    tint: "bg-slate-100 text-slate-500 ring-slate-200",
    accent: "bg-slate-400",
  },
};
