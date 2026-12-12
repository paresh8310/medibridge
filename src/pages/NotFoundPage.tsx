import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import { Logo } from "../components/Logo";
import { buttonStyles } from "../components/ui/Button";
import { useI18n } from "../i18n";

export function NotFoundPage() {
  const { t } = useI18n();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center">
      <Logo />
      <div className="mt-10 flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-white text-brand-500 shadow-card">
        <Compass className="h-7 w-7" />
      </div>
      <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-600">
        404
      </p>
      <h1 className="mt-2 text-[26px] font-semibold text-brand-800 sm:text-[32px]">
        {t("notFound.title")}
      </h1>
      <p className="mt-2 max-w-md text-[13.5px] leading-relaxed text-slate-500">
        {t("notFound.body")}
      </p>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <Link to="/" className={buttonStyles({ variant: "primary", size: "md" })}>
          <ArrowLeft className="h-4 w-4" /> {t("notFound.home")}
        </Link>
        <Link to="/app" className={buttonStyles({ variant: "outline", size: "md" })}>
          {t("notFound.dashboard")}
        </Link>
      </div>
      <p className="mt-8 text-[11px] text-slate-400">{t("nav.footer")}</p>
    </div>
  );
}
