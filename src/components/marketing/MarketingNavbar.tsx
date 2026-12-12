import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { Logo } from "../Logo";
import { buttonStyles } from "../ui/Button";
import { LanguageSwitcher } from "../i18n/LanguageSwitcher";
import { useI18n, type TranslationKey } from "../../i18n";
import { cn } from "../../lib/utils";

const LINKS: Array<{ href: string; labelKey: TranslationKey }> = [
  { href: "#home", labelKey: "marketing.home" },
  { href: "#features", labelKey: "marketing.features" },
  { href: "#how-it-works", labelKey: "marketing.howItWorks" },
  { href: "#about", labelKey: "marketing.about" },
];

export function MarketingNavbar() {
  const { t } = useI18n();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full transition-colors duration-200",
        scrolled
          ? "border-b border-slate-200/80 bg-white/90 backdrop-blur-md"
          : "border-b border-transparent bg-transparent",
      )}
    >
      <div className="page-container flex h-[72px] items-center justify-between gap-4">
        <Logo />

        <nav className="hidden items-center gap-1 md:flex" aria-label={t("nav.main")}>
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3.5 py-2 text-[13.5px] font-medium text-slate-600 transition-colors hover:bg-brand-50 hover:text-brand-800"
            >
              {t(link.labelKey)}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <LanguageSwitcher size="sm" className="mr-1" />
          <Link
            to="/doctor/login"
            className="mr-1 hidden text-[12.5px] font-medium text-slate-500 transition-colors hover:text-brand-800 lg:inline"
          >
            {t("marketing.forDoctors")}
          </Link>
          <Link to="/login" className={buttonStyles({ variant: "ghost", size: "sm" })}>
            {t("marketing.login")}
          </Link>
          <Link to="/signup" className={buttonStyles({ variant: "primary", size: "sm" })}>
            {t("marketing.getStarted")}
          </Link>
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? t("nav.closeMenu") : t("nav.openMenu")}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="animate-fade border-t border-slate-200 bg-white px-5 pb-5 pt-2 shadow-sm md:hidden">
          <nav className="flex flex-col" aria-label={t("nav.mobile")}>
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="border-b border-slate-100 py-3 text-sm font-medium text-slate-700 last:border-0"
              >
                {t(link.labelKey)}
              </a>
            ))}
            <Link
              to="/doctor/login"
              onClick={() => setOpen(false)}
              className="border-b border-slate-100 py-3 text-sm font-medium text-slate-700"
            >
              {t("marketing.doctorPortal")}
            </Link>
          </nav>
          <div className="mt-4">
            <LanguageSwitcher className="w-full" />
          </div>
          <div className="mt-3 flex flex-col gap-2">
            <Link
              to="/login"
              onClick={() => setOpen(false)}
              className={buttonStyles({ variant: "outline", size: "md" })}
            >
              {t("marketing.login")}
            </Link>
            <Link
              to="/signup"
              onClick={() => setOpen(false)}
              className={buttonStyles({ variant: "primary", size: "md" })}
            >
              {t("marketing.getStarted")}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
