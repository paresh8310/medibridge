import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  KeyRound,
  QrCode,
  Search,
  ShieldCheck,
  ShieldOff,
  Timer,
  UserRound,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { PageHeader } from "../../components/ui/PageHeader";
import { Card, CardHeader } from "../../components/ui/Card";
import { Button, buttonStyles } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { Switch } from "../../components/ui/Switch";
import { useAppData } from "../../context/DataContext";
import { useToast } from "../../components/ui/Toast";
import { useI18n, type TranslationKey } from "../../i18n";
import {
  SECTION_IDS,
  sectionLabelKey,
  sectionToCategory,
  type ExtractedDocument,
  type SectionId,
} from "../../lib/extract";
import {
  GRANT_DURATIONS,
  absoluteUrl,
  doctorAccessPath,
  grantStatus,
  timeLeft,
  type AccessGrant,
  type GrantDuration,
  type SharedRecord,
  type TimeLeftKey,
} from "../../lib/access";
import { categoryLabelKey } from "../../lib/documentMeta";
import type { DocumentCategory, MedicalDocument } from "../../lib/types";
import { cn, formatDateTime } from "../../lib/utils";

const SECTION_CATEGORY: Partial<Record<SectionId, DocumentCategory>> = {
  prescriptions: "Prescriptions",
  diagnosis: "Diagnosis Reports",
  labs: "Blood Reports",
};

const DURATION_LABEL: Record<GrantDuration, TranslationKey> = {
  "10m": "access.duration10m",
  "1h": "access.duration1h",
  "1d": "access.duration1d",
};

const TIME_LEFT_LABEL: Record<TimeLeftKey, TranslationKey> = {
  closed: "access.closed",
  soon: "access.closesSoon",
  oneMinute: "access.closesInOneMinute",
  minutes: "access.closesInMinutes",
  oneHour: "access.closesInOneHour",
  hours: "access.closesInHours",
  oneDay: "access.closesInOneDay",
  days: "access.closesInDays",
};

const STATUS_LABEL: Record<string, TranslationKey> = {
  active: "common.active",
  used: "access.statusUsed",
  expired: "common.expired",
  revoked: "common.revoked",
};

const STATUS_TONE = {
  active: "green",
  used: "blue",
  expired: "slate",
  revoked: "rose",
} as const;

function toSharedRecord(doc: MedicalDocument): SharedRecord {
  return {
    id: doc.id,
    title: doc.title,
    category: doc.category,
    date: doc.date,
    hospital: doc.hospital,
    doctor: doc.doctor,
    summary: doc.summary,
    fileName: doc.fileName,
    fileKind: doc.fileKind,
    storagePath: doc.storagePath,
  };
}

/** A section can hold an OCR result that has no matching library document yet. */
function fromExtracted(item: ExtractedDocument): SharedRecord {
  return {
    id: item.id,
    title: item.title,
    category: sectionToCategory(item.section),
    date: item.date,
    hospital: item.hospital,
    doctor: item.doctor || "—",
    summary: item.diagnosis || item.text.slice(0, 160),
    fileName: item.fileName,
    fileKind: item.fileKind,
  };
}

export function AccessPage() {
  const { documents, extracted, profile, grants, createGrant, revokeGrant } = useAppData();
  const { toast } = useToast();
  const { t } = useI18n();

  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  const [selectedSections, setSelectedSections] = useState<SectionId[]>([]);
  const [duration, setDuration] = useState<GrantDuration>("1h");
  const [oneTime, setOneTime] = useState(true);
  const [query, setQuery] = useState("");
  const [created, setCreated] = useState<AccessGrant | null>(null);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 20000);
    return () => window.clearInterval(timer);
  }, []);

  const sectionRecords = (section: SectionId) => {
    const map = new Map<string, SharedRecord>();
    const fileNames = new Set(
      extracted.filter((item) => item.section === section).map((item) => item.fileName),
    );

    documents
      .filter((doc) => fileNames.has(doc.fileName))
      .forEach((doc) => map.set(doc.fileName, toSharedRecord(doc)));

    extracted
      .filter((item) => item.section === section)
      .forEach((item) => {
        if (!map.has(item.fileName)) map.set(item.fileName, fromExtracted(item));
      });

    const category = SECTION_CATEGORY[section];
    if (category) {
      documents
        .filter((doc) => doc.category === category)
        .forEach((doc) => map.set(doc.fileName, toSharedRecord(doc)));
    }

    return [...map.values()];
  };

  const selectedRecords = useMemo(() => {
    const map = new Map<string, SharedRecord>();
    selectedDocs.forEach((id) => {
      const doc = documents.find((item) => item.id === id);
      if (doc) map.set(doc.fileName, toSharedRecord(doc));
    });
    selectedSections.forEach((section) => {
      sectionRecords(section).forEach((record) => map.set(record.fileName, record));
    });
    return [...map.values()];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDocs, selectedSections, documents, extracted]);

  const visibleDocs = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return documents;
    return documents.filter((doc) =>
      `${doc.title} ${doc.hospital} ${doc.fileName}`.toLowerCase().includes(term),
    );
  }, [documents, query]);

  const toggleDoc = (id: string) => {
    setSelectedDocs((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
    setCopied(false);
  };

  const toggleSection = (section: SectionId) => {
    setSelectedSections((current) =>
      current.includes(section)
        ? current.filter((item) => item !== section)
        : [...current, section],
    );
    setCopied(false);
  };

  const generate = async () => {
    if (selectedRecords.length === 0) return;
    try {
      const grant = await createGrant({
        duration,
        oneTime,
        patientName: profile.name,
        sectionIds: selectedSections,
        records: selectedRecords,
      });
      setCreated(grant);
      setCopied(false);
      toast({
        title: t("access.toastTitle"),
        description: t("access.toastBody"),
        tone: "success",
      });
    } catch {
      toast({ title: t("access.generateFailed"), tone: "error" });
    }
  };

  const stopShare = async (id: string) => {
    try {
      await revokeGrant(id);
      toast({
        title: t("access.revokedTitle"),
        description: t("access.revokedBody"),
        tone: "success",
      });
    } catch {
      toast({ title: t("access.revokeFailed"), tone: "error" });
    }
  };

  const createdLeft = created ? timeLeft(created.expiresAt, now) : null;
  const createdStatus = created ? grantStatus(created, now) : "active";

  const copyLink = async () => {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(absoluteUrl(doctorAccessPath(created.code)));
      setCopied(true);
      toast({ title: t("access.copiedTitle"), description: t("access.copiedBody") });
    } catch {
      toast({
        title: t("share.copyFailedTitle"),
        description: t("share.copyFailedBody"),
        tone: "error",
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              {t("access.eyebrow")}
            </span>
          </>
        }
        title={t("access.title")}
        description={t("access.description")}
        actions={
          <Link to="/app/records" className={buttonStyles({ variant: "outline", size: "md" })}>
            {t("access.backToShare")} <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader
            title={t("access.pickTitle")}
            description={t("access.pickBody")}
            action={
              <Badge tone={selectedRecords.length > 0 ? "blue" : "slate"}>
                {selectedRecords.length} {t("common.selected")}
              </Badge>
            }
          />

          <div className="space-y-5 p-5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                {t("access.sections")}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {SECTION_IDS.map((section) => {
                  const active = selectedSections.includes(section);
                  const count = sectionRecords(section).length;
                  return (
                    <button
                      key={section}
                      type="button"
                      onClick={() => toggleSection(section)}
                      aria-pressed={active}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors",
                        active
                          ? "border-brand-300 bg-brand-50 text-brand-800"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50",
                      )}
                    >
                      {active && <Check className="h-3 w-3" />}
                      {t(sectionLabelKey(section))}
                      <span className="text-[10px] text-slate-400">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                  {t("access.documents")}
                </p>
                {(selectedDocs.length > 0 || selectedSections.length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDocs([]);
                      setSelectedSections([]);
                    }}
                    className="text-[11px] font-medium text-slate-400 hover:text-rose-600"
                  >
                    {t("share.clearSelection")}
                  </button>
                )}
              </div>

              <div className="relative mt-2">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t("share.searchPlaceholder")}
                  aria-label={t("share.searchLabel")}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 text-[13px] text-slate-700 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
                />
              </div>

              <div className="mt-2 max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
                {visibleDocs.length === 0 ? (
                  <EmptyState
                    icon={FileText}
                    compact
                    title={t("share.noDocs")}
                    description={t("share.noDocsBody")}
                  />
                ) : (
                  visibleDocs.map((doc) => {
                    const checked = selectedDocs.includes(doc.id);
                    return (
                      <label
                        key={doc.id}
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-xl border p-2.5 transition-colors",
                          checked
                            ? "border-brand-300 bg-brand-50/60"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60",
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleDoc(doc.id)}
                          className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 accent-brand-800"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12.5px] font-semibold text-brand-800">
                            {doc.title}
                          </span>
                          <span className="mt-0.5 block truncate text-[11px] text-slate-400">
                            {t(categoryLabelKey(doc.category))} · {doc.hospital}
                          </span>
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader
              title={t("access.duration")}
              description={t("access.durationHint")}
              icon={
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
                  <Timer className="h-4 w-4" />
                </span>
              }
            />
            <div className="space-y-4 p-5">
              <div className="grid grid-cols-3 gap-2">
                {GRANT_DURATIONS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setDuration(item.value)}
                    aria-pressed={duration === item.value}
                    className={cn(
                      "rounded-xl border px-2 py-2.5 text-[12px] font-semibold transition-colors",
                      duration === item.value
                        ? "border-brand-800 bg-brand-800 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
                    )}
                  >
                    {t(DURATION_LABEL[item.value])}
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-slate-200 px-3.5">
                <Switch
                  id="one-time"
                  checked={oneTime}
                  onChange={setOneTime}
                  label={t("access.oneTime")}
                  description={t("access.oneTimeHint")}
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-[11.5px]">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">{t("access.sharedRecords")}</span>
                  <span className="font-semibold text-brand-800">{selectedRecords.length}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-slate-500">{t("access.duration")}</span>
                  <span className="font-semibold text-brand-800">
                    {t(DURATION_LABEL[duration])}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-slate-500">{t("share.permission")}</span>
                  <span className="font-semibold text-brand-800">{t("share.viewOnly")}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-slate-500">{t("access.opens")}</span>
                  <span className="font-semibold text-brand-800">
                    {oneTime ? t("access.oneUse") : t("access.untilExpiry")}
                  </span>
                </div>
              </div>

              <Button
                className="w-full"
                size="lg"
                onClick={generate}
                disabled={selectedRecords.length === 0}
              >
                <QrCode className="h-4 w-4" /> {t("access.generate")}
              </Button>
              <p className="text-center text-[11px] text-slate-400">
                {t("access.singleUseNote")}
              </p>
            </div>
          </Card>

          {created && (
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 bg-brand-800 px-5 py-3">
                <p className="text-[12px] font-semibold text-white">{t("access.qrTitle")}</p>
                <Badge tone={STATUS_TONE[createdStatus]} withDot>
                  {t(STATUS_LABEL[createdStatus])}
                </Badge>
              </div>
              <div className="p-5">
                <div className="mx-auto w-fit rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                  <QRCodeSVG
                    value={absoluteUrl(doctorAccessPath(created.code))}
                    size={168}
                    bgColor="#ffffff"
                    fgColor="#0E4A32"
                    level="M"
                  />
                </div>

                <p className="mt-4 text-center text-[11px] text-slate-400">
                  {t("access.code")}
                </p>
                <p className="mt-1 text-center font-mono text-[26px] font-semibold tracking-[0.28em] text-brand-800">
                  {created.code}
                </p>
                <p className="mt-1 text-center text-[11px] text-slate-400">
                  {t("access.codeHint")}
                </p>

                <dl className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-[11.5px]">
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-slate-400">{t("access.sharedRecords")}</dt>
                    <dd className="text-right font-medium text-brand-800">
                      {created.records.length}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-slate-400">{t("access.expiresAt")}</dt>
                    <dd className="text-right font-medium text-brand-800">
                      {formatDateTime(created.expiresAt)}
                    </dd>
                  </div>
                  {createdLeft && (
                    <div className="flex items-start justify-between gap-3">
                      <dt className="text-slate-400">{t("access.closes")}</dt>
                      <dd className="text-right font-medium text-brand-800">
                        {t(TIME_LEFT_LABEL[createdLeft.key], { count: createdLeft.count })}
                      </dd>
                    </div>
                  )}
                </dl>

                <div className="mt-4 grid gap-2">
                  <Button variant="outline" onClick={copyLink}>
                    {copied ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    {copied ? t("access.copied") : t("access.copyLink")}
                  </Button>
                  <Link
                    to={doctorAccessPath(created.code)}
                    className={buttonStyles({ size: "md" })}
                  >
                    <ExternalLink className="h-4 w-4" /> {t("access.openLink")}
                  </Link>
                </div>

                <p className="mt-3 text-[10.5px] leading-relaxed text-slate-400">
                  {t("access.tokenNote")}
                </p>
              </div>
            </Card>
          )}
        </div>
      </div>

      <Card>
        <CardHeader
          title={t("access.activeTitle")}
          description={t("access.activeBody")}
          action={
            <Badge tone="green" withDot>
              {t("access.activeCount", {
                count: grants.filter((grant) => grantStatus(grant) === "active").length,
              })}
            </Badge>
          }
        />

        {grants.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={ShieldCheck}
              compact
              title={t("access.empty")}
              description={t("access.emptyBody")}
            />
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {grants.map((grant) => {
              const status = grantStatus(grant, now);
              const left = timeLeft(grant.expiresAt, now);
              return (
                <li key={grant.id} className="p-4 sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[13px] font-semibold text-brand-800">
                          {t(
                            grant.records.length === 1
                              ? "access.grantTitleOne"
                              : "access.grantTitle",
                            { count: grant.records.length },
                          )}
                        </p>
                        <Badge tone={STATUS_TONE[status]} withDot>
                          {t(STATUS_LABEL[status])}
                        </Badge>
                        {grant.oneTime && (
                          <span className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                            {t("access.oneUse")}
                          </span>
                        )}
                      </div>

                      {grant.sectionIds.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {grant.sectionIds.map((section) => (
                            <span
                              key={section}
                              className="rounded-md border border-brand-100 bg-brand-50 px-1.5 py-0.5 text-[10px] font-medium text-brand-700"
                            >
                              {t(sectionLabelKey(section))}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {t("access.expiresAt")} {formatDateTime(grant.expiresAt)}
                        </span>
                        {status === "active" && (
                          <span className="inline-flex items-center gap-1.5 font-medium text-brand-700">
                            <Timer className="h-3.5 w-3.5 text-brand-400" />
                            {t(TIME_LEFT_LABEL[left.key], { count: left.count })}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1.5">
                          <UserRound className="h-3.5 w-3.5 text-slate-400" />
                          {grant.openedBy
                            ? grant.openedAt
                              ? t("access.openedBy", {
                                  name: grant.openedBy.name,
                                  date: formatDateTime(grant.openedAt),
                                })
                              : t("access.openedByName", { name: grant.openedBy.name })
                            : t("access.notOpened")}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {grant.records.slice(0, 3).map((record) => (
                          <span
                            key={record.id}
                            className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500"
                          >
                            {record.title}
                          </span>
                        ))}
                        {grant.records.length > 3 && (
                          <span className="px-1.5 py-0.5 text-[10px] text-slate-400">
                            {t("share.more", { count: grant.records.length - 3 })}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[10.5px] tracking-wide text-slate-500">
                        {grant.code}
                      </span>
                      <Button
                        variant="dangerSoft"
                        size="sm"
                        disabled={status !== "active"}
                        onClick={() => void stopShare(grant.id)}
                      >
                        <ShieldOff className="h-3.5 w-3.5" />
                        {status === "active" ? t("access.stopShare") : t(STATUS_LABEL[status])}
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <p className="flex items-start gap-2 px-1 text-[11px] leading-relaxed text-slate-400">
        <KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        {t("access.footnote")}
      </p>
    </div>
  );
}
