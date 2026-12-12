import { Link } from "react-router-dom";
import { Logo } from "../Logo";
import { buttonStyles } from "../ui/Button";
import { ArrowRight } from "lucide-react";
import { useI18n } from "../../i18n";

export function MarketingFooter() {
  const { t } = useI18n();

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="page-container py-14">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Logo />
            <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-slate-500">
              {t("footer.tagline")}
            </p>
            <Link
              to="/signup"
              className={buttonStyles({ variant: "outline", size: "sm", className: "mt-5" })}
            >
              {t("marketing.getStarted")} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                {t("footer.product")}
              </p>
              <ul className="mt-3 space-y-2.5 text-[13px] text-slate-600">
                <li>
                  <a href="#features" className="hover:text-brand-800">
                    {t("marketing.features")}
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" className="hover:text-brand-800">
                    {t("marketing.howItWorks")}
                  </a>
                </li>
                <li>
                  <Link to="/doctor/access" className="hover:text-brand-800">
                    {t("marketing.doctorPortal")}
                  </Link>
                </li>
                <li>
                  <Link to="/app" className="hover:text-brand-800">
                    {t("nav.overview")}
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                {t("footer.account")}
              </p>
              <ul className="mt-3 space-y-2.5 text-[13px] text-slate-600">
                <li>
                  <Link to="/login" className="hover:text-brand-800">
                    {t("marketing.login")}
                  </Link>
                </li>
                <li>
                  <Link to="/signup" className="hover:text-brand-800">
                    {t("marketing.getStarted")}
                  </Link>
                </li>
                <li>
                  <Link to="/forgot-password" className="hover:text-brand-800">
                    {t("auth.forgot")}
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                {t("footer.project")}
              </p>
              <ul className="mt-3 space-y-2.5 text-[13px] text-slate-600">
                <li>
                  <a href="#about" className="hover:text-brand-800">
                    {t("marketing.about")}
                  </a>
                </li>
                <li>
                  <span className="text-slate-500">{t("footer.phase")}</span>
                </li>
                <li>
                  <span className="text-slate-500">React · TypeScript · Tailwind</span>
                </li>
                <li>
                  <span className="text-slate-500">{t("footer.noRealData")}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-slate-100 pt-6 text-[11.5px] text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>{t("footer.rights")}</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{t("landing.ctaNote")}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
