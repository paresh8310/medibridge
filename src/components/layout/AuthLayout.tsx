import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  QrCode,
  ShieldCheck,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "../Logo";
import { LanguageSwitcher } from "../i18n/LanguageSwitcher";
import { useI18n, type TranslationKey } from "../../i18n";
import { cn } from "../../lib/utils";

const CONTENT: Record<
  "patient" | "doctor",
  {
    eyebrow: TranslationKey;
    headline: TranslationKey;
    description: TranslationKey;
    points: Array<{ icon: LucideIcon; text: TranslationKey }>;
  }
> = {
  patient: {
    eyebrow: "auth.patientEyebrow",
    headline: "auth.patientHeadline",
    description: "auth.patientDescription",
    points: [
      { icon: ShieldCheck, text: "auth.patientPoint1" },
      { icon: QrCode, text: "auth.patientPoint2" },
      { icon: CheckCircle2, text: "auth.patientPoint3" },
    ],
  },
  doctor: {
    eyebrow: "auth.doctorEyebrow",
    headline: "auth.doctorHeadline",
    description: "auth.doctorDescription",
    points: [
      { icon: Stethoscope, text: "auth.doctorPoint1" },
      { icon: QrCode, text: "auth.doctorPoint2" },
      { icon: Lock, text: "auth.doctorPoint3" },
    ],
  },
};

export function AuthLayout({
  children,
  variant = "patient",
  heading,
  subheading,
  topRight,
  maxWidth = "max-w-[420px]",
}: {
  children: ReactNode;
  variant?: "patient" | "doctor";
  heading: string;
  subheading: string;
  topRight?: ReactNode;
  maxWidth?: string;
}) {
  const { t } = useI18n();
  const content = CONTENT[variant];

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[1.02fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-brand-800 px-12 py-10 lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0 opacity-[0.14]">
          <div className="grid-lines absolute inset-0" />
          <div className="animate-float absolute -right-24 top-10 h-80 w-80 rounded-full bg-accent-400 blur-[110px]" />
          <div className="animate-float absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-brand-400 blur-[100px] [animation-delay:-3s]" />
        </div>

        <div className="relative">
          <Logo dark />
        </div>

        <div className="relative mt-16 max-w-[440px]">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-accent-200">
            <span className="h-1.5 w-1.5 rounded-full bg-accent-400" />
            {t(content.eyebrow)}
          </span>
          <h2 className="mt-6 text-[34px] font-semibold leading-[1.15] tracking-[-0.02em] text-white">
            {t(content.headline)}
          </h2>
          <p className="mt-4 text-[14px] leading-relaxed text-white/65">
            {t(content.description)}
          </p>

          <ul className="mt-8 space-y-3.5">
            {content.points.map((point) => (
              <li key={point.text} className="flex items-center gap-3 text-[13px] text-white/85">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-accent-300">
                  <point.icon className="h-4 w-4" aria-hidden />
                </span>
                {t(point.text)}
              </li>
            ))}
          </ul>
        </div>

      </aside>

      <main className="flex min-h-screen flex-col">
        <div className="flex items-center justify-between gap-3 px-5 pt-5 sm:px-8 sm:pt-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg py-1.5 text-[12.5px] font-medium text-slate-500 transition-colors hover:text-brand-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {t("auth.backToSite")}
          </Link>
          <div className="lg:hidden">
            <Logo showTag={false} />
          </div>
          <div className="flex items-center gap-3">
            <LanguageSwitcher size="sm" />
            <div className="hidden lg:block">{topRight}</div>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div className={cn("animate-page w-full", maxWidth)}>
            <h1 className="text-[26px] font-semibold leading-tight text-brand-800 sm:text-[30px]">
              {heading}
            </h1>
            <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500">{subheading}</p>
            <div className="mt-7">{children}</div>
          </div>
        </div>

        <div className="px-5 pb-6 text-center sm:px-8">
          <p className="text-[11px] text-slate-400">{t("auth.copyright")}</p>
          <div className="mt-2 lg:hidden">{topRight}</div>
        </div>
      </main>
    </div>
  );
}
