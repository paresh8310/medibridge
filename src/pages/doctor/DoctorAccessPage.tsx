import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Hospital,
  KeyRound,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Timer,
  UserRound,
} from "lucide-react";
import { Logo } from "../../components/Logo";
import { Card } from "../../components/ui/Card";
import { Button, buttonStyles } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Input } from "../../components/ui/Input";
import { LanguageSwitcher } from "../../components/i18n/LanguageSwitcher";
import { useI18n, type TranslationKey } from "../../i18n";
import { redeemAccess, type RedeemRecord, type RedeemResult } from "../../lib/db";
import { categoryLabelKey } from "../../lib/documentMeta";
import { timeLeft, type TimeLeftKey } from "../../lib/access";
import type { DocumentCategory } from "../../lib/types";
import { formatDate, formatDateTime } from "../../lib/utils";

type Stage = "code" | "identity" | "records";

const STATUS_ERROR: Record<string, TranslationKey> = {
  used: "doctorAccess.used",
  expired: "doctorAccess.expired",
  revoked: "doctorAccess.revoked",
  not_found: "doctorAccess.notFound",
};

const TIME_LEFT_LABEL: Record<TimeLeftKey, TranslationKey> = {
  closed: "doctorAccess.timeLeftClosed",
  soon: "doctorAccess.timeLeftSoon",
  oneMinute: "doctorAccess.timeLeftOneMinute",
  minutes: "doctorAccess.timeLeftMinutes",
  oneHour: "doctorAccess.timeLeftOneHour",
  hours: "doctorAccess.timeLeftHours",
  oneDay: "doctorAccess.timeLeftOneDay",
  days: "doctorAccess.timeLeftDays",
};

interface DoctorRecord {
  id: string;
  title: string;
  category: DocumentCategory;
  hospital: string;
  doctor: string;
  date: string;
  summary: string;
  fileName: string;
  fileUrl: string | null;
}

const CATEGORIES: DocumentCategory[] = [
  "Prescriptions",
  "Blood Reports",
  "Scan Reports",
  "Diagnosis Reports",
  "Other Documents",
];

function toDoctorRecord(record: RedeemRecord, index: number): DoctorRecord {
  const category = CATEGORIES.includes(record.category as DocumentCategory)
    ? (record.category as DocumentCategory)
    : "Other Documents";
  return {
    id: record.id ?? `record-${index}`,
    title: record.title ?? "Record",
    category,
    hospital: record.hospital ?? "",
    doctor: record.doctor ?? "",
    date: record.record_date ?? "",
    summary: record.fields?.diagnosis ?? (record.text_content ?? "").slice(0, 200),
    fileName: record.fields?.fileName ?? record.title ?? "",
    fileUrl: record.file_url ?? null,
  };
}

/** Add the download flag to a signed storage link. */
function downloadHref(url: string, fileName: string) {
  try {
    const next = new URL(url);
    next.searchParams.set("download", fileName || "document");
    return next.toString();
  } catch {
    return url;
  }
}

export function DoctorAccessPage() {
  const { t } = useI18n();
  const [searchParams] = useSearchParams();

  const [stage, setStage] = useState<Stage>("code");
  const [code, setCode] = useState(() => (searchParams.get("code") ?? "").replace(/\D/g, "").slice(0, 6));
  const [name, setName] = useState("");
  const [registration, setRegistration] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; registration?: string }>({});
  const [error, setError] = useState<TranslationKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RedeemResult | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 20000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const fromLink = (searchParams.get("code") ?? "").replace(/\D/g, "").slice(0, 6);
    if (fromLink.length === 6) {
      setCode(fromLink);
      setStage("identity");
    }
  }, [searchParams]);

  const openByCode = (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (code.trim().length !== 6) return;
    setError(null);
    setStage("identity");
  };

  const openRecords = async (event: FormEvent) => {
    event.preventDefault();
    const next: { name?: string; registration?: string } = {};
    if (name.trim().length < 2) next.name = t("doctorAccess.errorName");
    if (registration.trim().length < 3) next.registration = t("doctorAccess.errorRegistration");
    setFieldErrors(next);
    if (Object.keys(next).length > 0) return;

    setBusy(true);
    try {
      const response = await redeemAccess(code.trim(), name.trim(), registration.trim());
      if (response.status !== "ok") {
        setError(STATUS_ERROR[response.status] ?? "doctorAccess.notFound");
        setStage("code");
        return;
      }
      setResult(response);
      setStage("records");
    } catch {
      setError("doctorAccess.notFound");
      setStage("code");
    } finally {
      setBusy(false);
    }
  };

  const records = (result?.records ?? []).map(toDoctorRecord);
  const resultLeft = result?.expires_at ? timeLeft(result.expires_at, now) : null;
  const errorBody: Record<string, TranslationKey> = {
    "doctorAccess.notFound": "doctorAccess.notFoundBody",
    "doctorAccess.used": "doctorAccess.usedBody",
    "doctorAccess.expired": "doctorAccess.expiredBody",
    "doctorAccess.revoked": "doctorAccess.revokedBody",
  };

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo to="/" />
          <div className="flex items-center gap-2">
            <span className="hidden text-[12px] font-medium text-slate-500 sm:block">
              {t("doctorAccess.portal")}
            </span>
            <LanguageSwitcher size="sm" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-5 flex items-center gap-2">
          <span className="text-[11px] text-slate-400">{t("doctorAccess.noLogin")}</span>
        </div>

        {error && (
          <Card className="p-6">
            <div className="flex flex-col items-center text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
                <ShieldAlert className="h-6 w-6" />
              </span>
              <h1 className="mt-3 text-[17px] font-semibold text-brand-800">{t(error)}</h1>
              <p className="mt-1 max-w-md text-[13px] leading-relaxed text-slate-500">
                {t(errorBody[error] ?? "doctorAccess.notFoundBody")}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setError(null);
                    setResult(null);
                    setStage("code");
                    setCode("");
                  }}
                >
                  <KeyRound className="h-4 w-4" /> {t("doctorAccess.tryAnother")}
                </Button>
                <Link to="/" className={buttonStyles({ variant: "ghost", size: "md" })}>
                  {t("doctorAccess.backHome")}
                </Link>
              </div>
            </div>
          </Card>
        )}

        {!error && stage === "code" && (
          <Card className="p-6 sm:p-8">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              <Lock className="h-3.5 w-3.5" /> {t("doctorAccess.eyebrow")}
            </div>
            <h1 className="mt-2 text-[22px] font-semibold leading-tight text-brand-800">
              {t("doctorAccess.title")}
            </h1>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">
              {t("doctorAccess.description")}
            </p>

            <form onSubmit={openByCode} className="mt-6 space-y-4">
              <Input
                label={t("doctorAccess.codeLabel")}
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                inputMode="numeric"
                autoComplete="one-time-code"
                hint={t("doctorAccess.codeHint")}
                leadingIcon={<KeyRound className="h-4 w-4" />}
                className="font-mono text-[18px] tracking-[0.3em]"
              />
              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={code.length !== 6}
                onClick={openByCode}
              >
                {t("doctorAccess.continue")} <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          </Card>
        )}

        {!error && stage === "identity" && (
          <Card className="p-6 sm:p-8">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5" /> {t("doctorAccess.identityEyebrow")}
            </div>
            <h1 className="mt-2 text-[22px] font-semibold leading-tight text-brand-800">
              {t("doctorAccess.identityTitle")}
            </h1>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">
              {t("doctorAccess.identityBody")}
            </p>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-[12px]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">{t("doctorAccess.codeLabel")}</span>
                <span className="font-mono font-semibold tracking-[0.2em] text-brand-800">
                  {code}
                </span>
              </div>
            </div>

            <form onSubmit={openRecords} className="mt-5 space-y-4">
              <Input
                label={t("doctorAccess.name")}
                value={name}
                onChange={(event) => setName(event.target.value)}
                error={fieldErrors.name}
                leadingIcon={<UserRound className="h-4 w-4" />}
              />
              <Input
                label={t("doctorAccess.registration")}
                value={registration}
                onChange={(event) => setRegistration(event.target.value)}
                error={fieldErrors.registration}
                hint={t("doctorAccess.registrationHint")}
                leadingIcon={<Stethoscope className="h-4 w-4" />}
              />
              <Button type="submit" size="lg" className="w-full" disabled={busy}>
                {busy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> {t("doctorAccess.opening")}
                  </>
                ) : (
                  <>
                    {t("doctorAccess.open")} <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>

            <p className="mt-4 text-[11.5px] leading-relaxed text-slate-400">
              {t("doctorAccess.singleUseNote")}
            </p>
          </Card>
        )}

        {!error && stage === "records" && result && (
          <div className="space-y-5">
            <Card className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-brand-800 px-5 py-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-300">
                    {t("doctorAccess.sharedWithYou")}
                  </p>
                  <p className="mt-0.5 text-[18px] font-semibold text-white">
                    {result.patient_name ?? ""}
                  </p>
                </div>
                <Badge tone="green" withDot>
                  {t("doctorAccess.activeNow")}
                </Badge>
              </div>
              <div className="grid gap-3 p-5 sm:grid-cols-2">
                <div className="flex items-center gap-2 text-[12px] text-slate-600">
                  <CalendarDays className="h-4 w-4 text-slate-400" />
                  {t("doctorAccess.expires")}{" "}
                  {result.expires_at ? formatDateTime(result.expires_at) : ""}
                </div>
                <div className="flex items-center gap-2 text-[12px] text-slate-600">
                  <Stethoscope className="h-4 w-4 text-slate-400" />
                  {name} · {registration}
                </div>
                {resultLeft && (
                  <div className="flex items-center gap-2 text-[12px] font-medium text-brand-700 sm:col-span-2">
                    <Timer className="h-4 w-4 text-brand-400" />
                    {t(TIME_LEFT_LABEL[resultLeft.key], { count: resultLeft.count })}
                  </div>
                )}
              </div>
            </Card>

            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[14px] font-semibold text-brand-800">
                {t("doctorAccess.recordsTitle")}
              </h2>
              <Badge tone="outline">
                {t(records.length === 1 ? "share.recordsOne" : "share.recordsMany", {
                  count: records.length,
                })}
              </Badge>
            </div>

            {records.length === 0 ? (
              <Card className="p-6 text-center text-[13px] text-slate-500">
                {t("doctorAccess.noRecords")}
              </Card>
            ) : (
              <ul className="space-y-3">
                {records.map((record) => (
                  <li key={record.id}>
                    <Card className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-semibold text-brand-800">
                            {record.title}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-slate-400">
                            {record.hospital} {record.date ? `· ${formatDate(record.date)}` : ""}
                          </p>
                        </div>
                        <Badge tone="blue">{t(categoryLabelKey(record.category))}</Badge>
                      </div>
                      {record.summary && (
                        <p className="mt-2 text-[12px] leading-relaxed text-slate-600">
                          {record.summary}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <FileText className="h-3 w-3" /> {record.fileName}
                        </span>
                        {record.doctor && (
                          <span className="inline-flex items-center gap-1">
                            <Hospital className="h-3 w-3" /> {record.doctor}
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {record.fileUrl ? (
                          <>
                            <a
                              href={record.fileUrl}
                              target="_blank"
                              rel="noreferrer noopener"
                              className={buttonStyles({ size: "sm", variant: "outline" })}
                            >
                              <ExternalLink className="h-3.5 w-3.5" /> {t("doctorAccess.openFile")}
                            </a>
                            <a
                              href={downloadHref(record.fileUrl, record.fileName)}
                              className={buttonStyles({ size: "sm", variant: "ghost" })}
                            >
                              <Download className="h-3.5 w-3.5" /> {t("doctorAccess.downloadFile")}
                            </a>
                          </>
                        ) : (
                          <span className="text-[11px] text-slate-400">{t("doctorAccess.noFile")}</span>
                        )}
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-[12px] leading-relaxed text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              {result.one_time !== false
                ? t("doctorAccess.usedNote")
                : t("doctorAccess.multiUseNote")}
            </div>

            <p className="text-[11px] leading-relaxed text-slate-400">
              {t("doctorAccess.viewOnlyNote")}
            </p>
            <p className="text-[11px] leading-relaxed text-slate-400">
              {t("doctorAccess.fileLinkNote")}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
