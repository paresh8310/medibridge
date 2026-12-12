import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Check,
  FileText,
  FolderTree,
  Layers,
  Lock,
  QrCode,
  ScanText,
  Share2,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UploadCloud,
  Wand2,
} from "lucide-react";
import { MarketingNavbar } from "../../components/marketing/MarketingNavbar";
import { MarketingFooter } from "../../components/marketing/MarketingFooter";
import { buttonStyles } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { useI18n, type TranslationKey } from "../../i18n";

const FEATURES: Array<{
  icon: typeof Layers;
  titleKey: TranslationKey;
  bodyKey: TranslationKey;
  statusKey: TranslationKey;
  tone: "blue" | "amber" | "cyan";
}> = [
  {
    icon: Layers,
    titleKey: "landing.feature1Title",
    bodyKey: "landing.feature1Body",
    statusKey: "common.available",
    tone: "blue",
  },
  {
    icon: Wand2,
    titleKey: "landing.feature2Title",
    bodyKey: "landing.feature2Body",
    statusKey: "common.available",
    tone: "blue",
  },
  {
    icon: ScanText,
    titleKey: "landing.feature3Title",
    bodyKey: "landing.feature3Body",
    statusKey: "common.available",
    tone: "blue",
  },
  {
    icon: QrCode,
    titleKey: "landing.feature4Title",
    bodyKey: "landing.feature4Body",
    statusKey: "common.available",
    tone: "blue",
  },
  {
    icon: Stethoscope,
    titleKey: "landing.feature5Title",
    bodyKey: "landing.feature5Body",
    statusKey: "common.available",
    tone: "blue",
  },
];

const STEPS: Array<{
  icon: typeof UploadCloud;
  titleKey: TranslationKey;
  bodyKey: TranslationKey;
  noteKey: TranslationKey;
}> = [
  {
    icon: UploadCloud,
    titleKey: "landing.step1Title",
    bodyKey: "landing.step1Body",
    noteKey: "landing.step1Note",
  },
  {
    icon: ScanText,
    titleKey: "landing.step2Title",
    bodyKey: "landing.step2Body",
    noteKey: "landing.step2Note",
  },
  {
    icon: FolderTree,
    titleKey: "landing.step3Title",
    bodyKey: "landing.step3Body",
    noteKey: "landing.step3Note",
  },
  {
    icon: Share2,
    titleKey: "landing.step4Title",
    bodyKey: "landing.step4Body",
    noteKey: "landing.step4Note",
  },
];

const BENEFITS: Array<{ titleKey: TranslationKey; bodyKey: TranslationKey }> = [
  { titleKey: "landing.benefit1Title", bodyKey: "landing.benefit1Body" },
  { titleKey: "landing.benefit2Title", bodyKey: "landing.benefit2Body" },
  { titleKey: "landing.benefit3Title", bodyKey: "landing.benefit3Body" },
  { titleKey: "landing.benefit4Title", bodyKey: "landing.benefit4Body" },
];

const INCLUDED: TranslationKey[] = [
  "landing.included1",
  "landing.included2",
  "landing.included3",
  "landing.included4",
  "landing.included5",
  "landing.included6",
];

const NOT_INCLUDED: TranslationKey[] = [
  "landing.notIncluded1",
  "landing.notIncluded2",
  "landing.notIncluded3",
  "landing.notIncluded4",
  "landing.notIncluded5",
  "landing.notIncluded6",
];

export function LandingPage() {
  const { t } = useI18n();
  const navigate = useNavigate();

  const openPatient = (path: string) => {
    navigate(path);
  };

  return (
    <div className="bg-canvas">
      <MarketingNavbar />

      <main id="home">
        {/* Hero */}
        <section className="relative overflow-hidden pb-16 pt-10 sm:pb-24 sm:pt-16">
          <div className="pointer-events-none absolute inset-0 -z-10">
            <div className="grid-lines absolute inset-x-0 top-0 h-[520px] [mask-image:linear-gradient(to_bottom,black,transparent)] opacity-70" />
            <div className="animate-float absolute -right-32 -top-24 h-[420px] w-[420px] rounded-full bg-accent-200/25 blur-[110px]" />
            <div className="animate-float absolute -left-40 top-40 h-[360px] w-[360px] rounded-full bg-brand-200/30 blur-[110px] [animation-delay:-4s]" />
          </div>

          <div className="page-container grid items-center gap-14 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
            <div className="max-w-xl">
              <div className="animate-rise inline-flex items-center gap-2 rounded-full border border-brand-200/80 bg-white/80 px-3 py-1.5 text-[11.5px] font-semibold text-brand-700 shadow-sm backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-accent-600" aria-hidden />
                {t("landing.badge")}
              </div>

              <h1 className="animate-rise mt-6 text-[36px] font-semibold leading-[1.08] tracking-[-0.025em] text-brand-800 sm:text-[52px] lg:text-[54px]">
                {t("landing.titleLine1")}
                <span className="block text-brand-500">{t("landing.titleLine2")}</span>
              </h1>

              <p className="animate-rise mt-5 max-w-lg text-[15px] leading-relaxed text-slate-600 sm:text-base">
                {t("landing.subtitle")}
              </p>

              <div className="animate-rise mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => openPatient("/app")}
                  className={buttonStyles({ variant: "primary", size: "lg" })}
                >
                  {t("landing.ctaPrimary")} <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#how-it-works"
                  className={buttonStyles({ variant: "outline", size: "lg" })}
                >
                  {t("landing.ctaSecondary")}
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-slate-500">
                {[
                  { icon: ShieldCheck, label: t("landing.trust1") },
                  { icon: Lock, label: t("landing.trust2") },
                  { icon: Stethoscope, label: t("landing.trust3") },
                ].map((item) => (
                  <span key={item.label} className="inline-flex items-center gap-1.5">
                    <item.icon className="h-3.5 w-3.5 text-accent-600" aria-hidden />
                    {item.label}
                  </span>
                ))}
              </div>

              <p className="mt-5 text-[11.5px] text-slate-400">{t("landing.phaseNote")}</p>
            </div>

            {/* App preview. Shows at a glance what the product does. */}
            <div className="animate-pop relative mx-auto w-full max-w-[440px] lg:mx-0 lg:max-w-none">
              <div className="pointer-events-none absolute -inset-8 -z-10 rounded-[2.5rem] bg-[radial-gradient(65%_60%_at_55%_30%,rgba(45,212,191,0.22),transparent_72%)]" />

              <div className="relative rounded-3xl border border-slate-200/80 bg-white/90 p-4 shadow-float backdrop-blur sm:p-5">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-brand-900 text-[11px] font-semibold text-white">
                      AR
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-semibold text-brand-800">
                        {t("landing.shareCardTitle")}
                      </p>
                      <p className="truncate text-[10.5px] text-slate-400">
                        {t("landing.shareCardSharedWith")}: Dr. Meera Iyer
                      </p>
                    </div>
                  </div>
                  <Badge tone="green" withDot>
                    {t("common.active")}
                  </Badge>
                </div>

                <div className="stagger mt-3 space-y-2">
                  {[
                    { name: "Cardiology consultation note", date: "21 Jul 2026" },
                    { name: "Complete blood count", date: "18 Nov 2026" },
                    { name: "Lipid profile & HbA1c", date: "14 Sep 2026" },
                  ].map((doc) => (
                    <div
                      key={doc.name}
                      className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white text-brand-500 ring-1 ring-slate-200">
                        <FileText className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-medium text-brand-800">{doc.name}</p>
                        <p className="text-[10.5px] text-slate-400">{doc.date}</p>
                      </div>
                      <Check className="h-3.5 w-3.5 text-accent-600" aria-hidden />
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center gap-3 rounded-xl border border-brand-100 bg-brand-50/60 p-3">
                  <div className="grid h-11 w-11 shrink-0 grid-cols-5 grid-rows-5 gap-0.5 rounded-md bg-white p-1 ring-1 ring-slate-200">
                    {Array.from({ length: 25 }).map((_, index) => (
                      <span
                        key={index}
                        className={`rounded-[1px] ${
                          [0, 1, 3, 4, 5, 9, 10, 12, 14, 15, 19, 20, 21, 23, 24].includes(index)
                            ? "bg-brand-800"
                            : "bg-transparent"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold text-brand-800">
                        {t("landing.shareCardQr")}
                      </p>
                      <span className="text-[10px] font-semibold tabular-nums text-slate-400">
                        9:58
                      </span>
                    </div>
                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-brand-100">
                      <div className="h-full w-[62%] rounded-full bg-accent-500" />
                    </div>
                    <p className="mt-1.5 truncate text-[10.5px] text-slate-500">
                      {t("landing.shareCardQrNote")}
                    </p>
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-5 -left-3 hidden items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-float sm:flex">
                <ShieldCheck className="h-4 w-4 text-accent-600" />
                <div>
                  <p className="text-[10.5px] font-semibold text-brand-800">
                    {t("landing.shareCardRevoked")}
                  </p>
                  <p className="text-[9px] text-slate-400">{t("landing.shareCardRevokedNote")}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="page-container mt-16 sm:mt-20">
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white/70 px-5 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                {t("landing.stripTitle")}
              </p>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[12.5px] font-medium text-slate-600">
                <span className="inline-flex items-center gap-2">
                  <FileText className="h-4 w-4 text-brand-400" /> {t("landing.strip1")}
                </span>
                <span className="inline-flex items-center gap-2">
                  <Layers className="h-4 w-4 text-brand-400" /> {t("landing.strip2")}
                </span>
                <span className="inline-flex items-center gap-2">
                  <ScanText className="h-4 w-4 text-brand-400" /> {t("landing.strip3")}
                </span>
                <span className="inline-flex items-center gap-2">
                  <QrCode className="h-4 w-4 text-brand-400" /> {t("landing.strip4")}
                </span>
              </div>
            </div>
          </div>

          <div className="page-container mt-5">
            <div className="rounded-2xl border border-brand-200 bg-white p-5 shadow-card sm:p-6">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-xl">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-600">
                    {t("landing.exploreEyebrow")}
                  </p>
                  <h2 className="mt-2 text-[20px] font-semibold leading-tight text-brand-800 sm:text-[24px]">
                    {t("landing.exploreTitle")}
                  </h2>
                  <p className="mt-2 text-[13px] leading-relaxed text-slate-500">
                    {t("landing.exploreBody")}
                  </p>
                </div>
                <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 lg:w-auto lg:min-w-[360px]">
                  <Link
                    to="/signup"
                    className="inline-flex h-11 items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-left text-[12.5px] font-semibold text-brand-800 transition-colors hover:border-brand-300 hover:bg-brand-50"
                  >
                    {t("auth.createAccount")}
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-brand-500" aria-hidden />
                  </Link>
                  <Link
                    to="/doctor/access"
                    className="inline-flex h-11 items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-left text-[12.5px] font-semibold text-brand-800 transition-colors hover:border-brand-300 hover:bg-brand-50"
                  >
                    {t("marketing.doctorPortal")}
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-brand-500" aria-hidden />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section
          id="features"
          className="scroll-mt-24 border-y border-slate-200/70 bg-white py-20 sm:py-24"
        >
          <div className="page-container">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-600">
                {t("landing.featuresEyebrow")}
              </p>
              <h2 className="mt-3 text-[30px] font-semibold leading-tight sm:text-[38px]">
                {t("landing.featuresTitle")}
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-slate-500">
                {t("landing.featuresBody")}
              </p>
            </div>

            <div className="stagger mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
              {FEATURES.map((feature, index) => (
                <article
                  key={feature.titleKey}
                  className={`hover-lift group rounded-2xl border border-slate-200/80 bg-canvas/60 p-6 hover:border-brand-200 hover:bg-white ${
                    index < 3 ? "lg:col-span-2" : "lg:col-span-3"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-brand-600 shadow-sm">
                      <feature.icon className="h-5 w-5" aria-hidden />
                    </div>
                    <Badge tone={feature.tone}>{t(feature.statusKey)}</Badge>
                  </div>
                  <h3 className="mt-5 text-[16px] font-semibold text-brand-800">
                    {t(feature.titleKey)}
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500">
                    {t(feature.bodyKey)}
                  </p>
                </article>
              ))}
            </div>

            <p className="mt-6 text-[11.5px] text-slate-400">{t("landing.featuresFootnote")}</p>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-24 py-20 sm:py-24">
          <div className="page-container">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-xl">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-600">
                  {t("landing.howEyebrow")}
                </p>
                <h2 className="mt-3 text-[30px] font-semibold leading-tight sm:text-[38px]">
                  {t("landing.howTitle")}
                </h2>
              </div>
              <p className="max-w-sm text-[13.5px] leading-relaxed text-slate-500">
                {t("landing.howBody")}
              </p>
            </div>

            <ol className="relative mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
              <div
                className="pointer-events-none absolute left-0 right-0 top-[46px] hidden border-t border-dashed border-slate-300 lg:block"
                aria-hidden
              />
              {STEPS.map((step, index) => (
                <li key={step.titleKey} className="relative">
                  <div className="hover-lift relative h-full rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card hover:border-brand-200">
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-900 text-accent-300 shadow-sm">
                        <step.icon className="h-5 w-5" aria-hidden />
                      </div>
                      <span className="text-[11px] font-semibold tabular-nums text-slate-300">
                        0{index + 1}
                      </span>
                    </div>
                    <h3 className="mt-5 text-[16px] font-semibold text-brand-800">
                      {t(step.titleKey)}
                    </h3>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500">
                      {t(step.bodyKey)}
                    </p>
                    <p className="mt-4 inline-flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-wide text-slate-400">
                      <span className="h-1 w-1 rounded-full bg-accent-500" />
                      {t(step.noteKey)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Benefits */}
        <section className="overflow-hidden border-y border-slate-200/70 bg-white py-20 sm:py-24">
          <div className="page-container grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-600">
                {t("landing.whyEyebrow")}
              </p>
              <h2 className="mt-3 text-[30px] font-semibold leading-tight sm:text-[38px]">
                {t("landing.whyTitle")}
              </h2>
              <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-slate-500">
                {t("landing.whyBody")}
              </p>

              <ul className="mt-8 space-y-5">
                {BENEFITS.map((benefit) => (
                  <li key={benefit.titleKey} className="flex gap-3.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-50 text-accent-700 ring-1 ring-accent-200">
                      <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-brand-800">{t(benefit.titleKey)}</p>
                      <p className="mt-1 text-[13.5px] leading-relaxed text-slate-500">
                        {t(benefit.bodyKey)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative mx-auto w-full max-w-md">
              <div className="pointer-events-none absolute -inset-8 -z-10 rounded-[2rem] bg-[radial-gradient(60%_60%_at_60%_30%,rgba(99,102,241,0.16),transparent_70%)]" />

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-float sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                      {t("landing.shareCardTitle")}
                    </p>
                    <p className="mt-1 text-[15px] font-semibold text-brand-800">
                      {t("landing.shareCardScope")}
                    </p>
                  </div>
                  <Badge tone="green" withDot>
                    {t("common.active")}
                  </Badge>
                </div>

                <div className="mt-5 space-y-2">
                  {[
                    { name: "Cardiology consultation note", date: "21 Jul 2026" },
                    { name: "Complete blood count", date: "18 Nov 2026" },
                    { name: "Lipid profile & HbA1c", date: "14 Sep 2026" },
                  ].map((doc) => (
                    <div
                      key={doc.name}
                      className="flex items-center gap-3 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2.5"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-white text-brand-500 ring-1 ring-slate-200">
                        <FileText className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-medium text-brand-800">{doc.name}</p>
                        <p className="text-[10.5px] text-slate-400">{doc.date}</p>
                      </div>
                      <Check className="h-3.5 w-3.5 text-accent-600" aria-hidden />
                    </div>
                  ))}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-slate-400">
                      {t("landing.shareCardSharedWith")}
                    </p>
                    <p className="mt-0.5 text-[12px] font-medium text-brand-800">Dr. Meera Iyer</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-slate-400">
                      {t("landing.shareCardWindow")}
                    </p>
                    <p className="mt-0.5 text-[12px] font-medium text-brand-800">7 days</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-3 rounded-xl border border-brand-100 bg-brand-50/60 p-3">
                  <div className="grid h-11 w-11 shrink-0 grid-cols-5 grid-rows-5 gap-0.5 rounded-md bg-white p-1 ring-1 ring-slate-200">
                    {Array.from({ length: 25 }).map((_, index) => (
                      <span
                        key={index}
                        className={`rounded-[1px] ${
                          [0, 1, 3, 4, 5, 9, 10, 12, 14, 15, 19, 20, 21, 23, 24].includes(index)
                            ? "bg-brand-800"
                            : "bg-transparent"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-brand-800">
                      {t("landing.shareCardQr")}
                    </p>
                    <p className="mt-0.5 text-[10.5px] leading-snug text-slate-500">
                      {t("landing.shareCardQrNote")}
                    </p>
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-6 -left-4 hidden items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-float sm:flex">
                <ShieldCheck className="h-4 w-4 text-accent-600" />
                <div>
                  <p className="text-[10.5px] font-semibold text-brand-800">
                    {t("landing.shareCardRevoked")}
                  </p>
                  <p className="text-[9px] text-slate-400">{t("landing.shareCardRevokedNote")}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* About / project */}
        <section id="about" className="scroll-mt-24 py-20 sm:py-24">
          <div className="page-container grid gap-10 lg:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-600">
                {t("landing.aboutEyebrow")}
              </p>
              <h2 className="mt-3 text-[30px] font-semibold leading-tight sm:text-[38px]">
                {t("landing.aboutTitle")}
              </h2>
              <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-slate-500">
                {t("landing.aboutBody")}
              </p>
              <p className="mt-4 max-w-lg text-[13.5px] leading-relaxed text-slate-500">
                {t("landing.aboutBody2")}
              </p>

            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="hover-lift rounded-2xl border border-slate-200 bg-white p-5 shadow-card hover:border-brand-200">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  {t("landing.includedTitle")}
                </p>
                <ul className="mt-3 space-y-2 text-[12.5px] text-slate-600">
                  {INCLUDED.map((key) => (
                    <li key={key} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-600" />
                      {t(key)}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="hover-lift rounded-2xl border border-slate-200 bg-white p-5 shadow-card hover:border-brand-200 sm:mt-8">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  {t("landing.notIncludedTitle")}
                </p>
                <ul className="mt-3 space-y-2 text-[12.5px] text-slate-500">
                  {NOT_INCLUDED.map((key) => (
                    <li key={key} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-300" />
                      {t(key)}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-brand-800 p-5 text-white shadow-card sm:col-span-2">
                <div className="flex items-start gap-3">
                  <Stethoscope className="mt-0.5 h-5 w-5 text-accent-300" />
                  <div>
                    <p className="text-[13px] font-semibold">{t("landing.doctorCardTitle")}</p>
                    <p className="mt-1 text-[12px] leading-relaxed text-white/70">
                      {t("landing.doctorCardBody")}
                    </p>
                    <Link
                      to="/doctor/access"
                      className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-accent-300 hover:text-accent-200"
                    >
                      {t("landing.doctorCardLink")} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="pb-20 sm:pb-24">
          <div className="page-container">
            <div className="relative overflow-hidden rounded-3xl bg-brand-800 px-6 py-12 shadow-float sm:px-12 sm:py-14">
              <div className="pointer-events-none absolute inset-0 opacity-[0.12]">
                <div className="grid-lines absolute inset-0" />
                <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-accent-400 blur-[90px]" />
              </div>
              <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
                <div className="max-w-xl">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-300">
                    {t("landing.ctaEyebrow")}
                  </p>
                  <h2 className="mt-3 text-[28px] font-semibold leading-tight text-white sm:text-[36px]">
                    {t("landing.ctaTitle")}
                  </h2>
                  <p className="mt-3 text-[14px] leading-relaxed text-white/70">
                    {t("landing.ctaBody")}
                  </p>
                </div>
                <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                  <button
                    type="button"
                    onClick={() => openPatient("/app")}
                    className={buttonStyles({
                      variant: "accent",
                      size: "lg",
                      className: "w-full sm:w-auto",
                    })}
                  >
                    {t("landing.ctaButton")} <ArrowRight className="h-4 w-4" />
                  </button>
                  <Link
                    to="/login"
                    className={buttonStyles({
                      variant: "lightOutline",
                      size: "lg",
                      className: "w-full sm:w-auto",
                    })}
                  >
                    {t("landing.ctaSignIn")}
                  </Link>
                </div>
              </div>
              <p className="relative mt-8 text-[11px] text-white/45">{t("landing.ctaNote")}</p>
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
