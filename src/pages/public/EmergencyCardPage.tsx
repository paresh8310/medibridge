import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Droplets,
  HeartPulse,
  Loader2,
  Phone,
  Pill,
  ShieldAlert,
  ShieldOff,
  TriangleAlert,
} from "lucide-react";
import { Logo } from "../../components/Logo";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { buttonStyles } from "../../components/ui/Button";
import { LanguageSwitcher } from "../../components/i18n/LanguageSwitcher";
import { useI18n } from "../../i18n";
import { getEmergencyCard, type PublicEmergencyCard } from "../../lib/db";

export function EmergencyCardPage() {
  const { token } = useParams();
  const { t } = useI18n();
  const [card, setCard] = useState<PublicEmergencyCard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    if (!token) {
      setCard({ status: "not_found" });
      setLoading(false);
      return;
    }
    void getEmergencyCard(token)
      .then((result) => {
        if (active) setCard(result);
      })
      .catch(() => {
        if (active) setCard({ status: "not_found" });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const visible = card?.status === "ok";
  const medicines = Array.isArray(card?.medicines)
    ? card?.medicines
    : typeof card?.medicines === "string" && card.medicines
      ? card.medicines.split(",").map((item) => item.trim())
      : [];

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 w-full max-w-2xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo to="/" />
          <LanguageSwitcher size="sm" />
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-4 flex items-center gap-2">
          <span className="text-[11px] text-slate-400">{t("emergency.publicNote")}</span>
        </div>

        {loading ? (
          <Card className="flex items-center justify-center p-10 text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin" />
          </Card>
        ) : !visible ? (
          <Card className="p-6">
            <div className="flex flex-col items-center text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 ring-1 ring-slate-200">
                <ShieldOff className="h-6 w-6" />
              </span>
              <h1 className="mt-3 text-[17px] font-semibold text-brand-800">
                {card?.status === "disabled" ? t("emergency.off") : t("emergency.notFound")}
              </h1>
              <p className="mt-1 max-w-md text-[13px] leading-relaxed text-slate-500">
                {card?.status === "disabled" ? t("emergency.offBody") : t("emergency.notFoundBody")}
              </p>
              <Link to="/" className={buttonStyles({ variant: "outline", size: "md", className: "mt-4" })}>
                {t("doctorAccess.backHome")}
              </Link>
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between gap-3 bg-rose-600 px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white">
                    <HeartPulse className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-rose-100">
                      {t("emergency.cardTitle")}
                    </p>
                    <p className="text-[15px] font-semibold text-white">{card?.name ?? ""}</p>
                  </div>
                </div>
                <Badge tone="rose" className="bg-white/15 text-white ring-white/20">
                  {t("emergency.emergencyOnly")}
                </Badge>
              </div>

              <div className="divide-y divide-slate-100">
                <div className="flex items-start gap-3 px-5 py-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
                    <Droplets className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                      {t("emergency.bloodGroup")}
                    </p>
                    <p className="mt-0.5 text-[20px] font-semibold text-brand-800">
                      {card?.blood_group ?? ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 px-5 py-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-100">
                    <TriangleAlert className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                      {t("emergency.allergies")}
                    </p>
                    <p className="mt-0.5 text-[14px] font-medium leading-relaxed text-brand-800">
                      {card?.allergies ?? ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 px-5 py-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                    <Pill className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                      {t("emergency.medicines")}
                    </p>
                    <ul className="mt-0.5 space-y-0.5">
                      {medicines.map((medicine) => (
                        <li key={medicine} className="text-[14px] font-medium text-brand-800">
                          {medicine}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex items-start gap-3 px-5 py-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
                    <Phone className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                      {t("emergency.contact")}
                    </p>
                    <p className="mt-0.5 text-[14px] font-semibold text-brand-800">
                      {card?.contact_name ?? ""}
                    </p>
                    <p className="text-[12px] text-slate-500">{card?.contact_phone ?? ""}</p>
                  </div>
                </div>
              </div>
            </Card>

            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-[12px] leading-relaxed text-amber-900">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              {t("emergency.onlyThese")}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
