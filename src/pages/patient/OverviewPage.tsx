import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  Droplets,
  FileText,
  FolderOpen,
  History,
  Phone,
  Plus,
  QrCode,
  ScanLine,
  Settings,
  Share2,
  Stethoscope,
  TrendingUp,
  UploadCloud,
} from "lucide-react";
import { PageHeader } from "../../components/ui/PageHeader";
import { Card, CardHeader } from "../../components/ui/Card";
import { Button, buttonStyles } from "../../components/ui/Button";
import { StatCard } from "../../components/ui/StatCard";
import { Badge } from "../../components/ui/Badge";
import { Avatar } from "../../components/ui/Avatar";
import { Skeleton } from "../../components/ui/Skeleton";
import { Progress } from "../../components/ui/Progress";
import { DocumentPreviewModal } from "../../components/DocumentPreviewModal";
import { SummaryCard } from "../../components/SummaryCard";
import { summarizeRecords, fetchCachedSummary } from "../../lib/summary";
import { categoryLabelKey, categoryMeta } from "../../lib/documentMeta";
import { useAppData } from "../../context/DataContext";
import { grantStatus } from "../../lib/access";
import { useI18n } from "../../i18n";
import { formatDate } from "../../lib/utils";
import type { MedicalDocument } from "../../lib/types";

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <Skeleton className="h-56 rounded-2xl" />
        <div className="grid gap-5 sm:grid-cols-2 lg:col-span-2">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-[118px] rounded-2xl" />
          ))}
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  );
}

export function OverviewPage() {
  const { t } = useI18n();
  const { documents, grants, profile, loading } = useAppData();
  const [preview, setPreview] = useState<MedicalDocument | null>(null);

  const sorted = [...documents].sort((a, b) => b.date.localeCompare(a.date));
  const prescriptions = documents.filter((doc) => doc.category === "Prescriptions").length;
  const bloodReports = documents.filter((doc) => doc.category === "Blood Reports").length;
  const scans = documents.filter((doc) => doc.category === "Scan Reports").length;
  const activeGrants = grants.filter((grant) => grantStatus(grant) === "active");

  const quickActions = [
    {
      label: t("overview.actionUpload"),
      description: t("overview.actionUploadBody"),
      icon: UploadCloud,
      to: "/app/upload",
    },
    {
      label: t("overview.actionShare"),
      description: t("overview.actionShareBody"),
      icon: Share2,
      to: "/app/share/access",
    },
    {
      label: t("overview.actionHistory"),
      description: t("overview.actionHistoryBody"),
      icon: History,
      to: "/app/history",
    },
    {
      label: t("overview.actionSettings"),
      description: t("overview.actionSettingsBody"),
      icon: Settings,
      to: "/app/settings",
    },
  ];

  const historyPreview = [...documents]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3)
    .map((doc) => ({
      date: doc.date,
      hospital: doc.hospital || "—",
      type: doc.title,
      doctor: doc.doctor || "—",
    }));

  const hour = new Date().getHours();
  const greetingKey =
    hour < 12
      ? "overview.greetingMorning"
      : hour < 17
        ? "overview.greetingAfternoon"
        : "overview.greetingEvening";

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              {t("overview.eyebrow")}
            </span>
          </>
        }
        title={t(greetingKey, { name: profile.name.split(" ")[0] })}
        description={t("overview.description")}
        actions={
          <>
            <Link to="/app/share/access" className={buttonStyles({ variant: "outline", size: "md" })}>
              <Share2 className="h-4 w-4" /> {t("overview.shareRecords")}
            </Link>
            <Link to="/app/upload" className={buttonStyles({ variant: "primary", size: "md" })}>
              <Plus className="h-4 w-4" /> {t("overview.quickUpload")}
            </Link>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="relative overflow-hidden p-5">
          <div
            className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-accent-100/50 blur-2xl"
            aria-hidden
          />
          <div className="relative flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <Avatar name={profile.name} size="lg" />
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold text-brand-800">{profile.name}</p>
                <p className="mt-0.5 text-[11.5px] text-slate-400">{profile.patientId}</p>
              </div>
            </div>
            <Badge tone="green" withDot>
              {t("overview.verified")}
            </Badge>
          </div>

          <dl className="relative mt-5 grid grid-cols-2 gap-x-3 gap-y-3.5 text-[12px]">
            <div>
              <dt className="flex items-center gap-1.5 text-slate-400">
                <Droplets className="h-3.5 w-3.5" /> {t("overview.bloodGroup")}
              </dt>
              <dd className="mt-0.5 font-medium text-brand-800">{profile.bloodGroup || "—"}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-slate-400">
                <FolderOpen className="h-3.5 w-3.5" /> {t("overview.totalDocuments")}
              </dt>
              <dd className="mt-0.5 font-medium text-brand-800">{documents.length}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-slate-400">
                <Phone className="h-3.5 w-3.5" /> {t("overview.phone")}
              </dt>
              <dd className="mt-0.5 truncate font-medium text-brand-800">{profile.phone}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-slate-400">
                <CalendarDays className="h-3.5 w-3.5" /> {t("overview.memberSince")}
              </dt>
              <dd className="mt-0.5 font-medium text-brand-800">
                {formatDate(profile.memberSince, { day: undefined })}
              </dd>
            </div>
          </dl>

          <div className="relative mt-5 border-t border-slate-100 pt-4">
            <Progress
              value={78}
              label={t("overview.profileCompleteness")}
              showValue
              tone="accent"
            />
            <div className="mt-3 flex items-center justify-between gap-2">
              <Link
                to="/app/profile"
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-700 hover:text-brand-900"
              >
                {t("overview.viewProfile")} <ChevronRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </Card>

        <div className="grid gap-5 sm:grid-cols-2 lg:col-span-2">
          <StatCard
            label={t("overview.totalDocuments")}
            value={documents.length}
            icon={FolderOpen}
            hint={t("overview.acrossCategories")}
            tone="navy"
            action={
              <Link
                to="/app/records"
                className="rounded-md p-1.5 text-slate-300 hover:bg-slate-50 hover:text-brand-600"
                aria-label={t("common.viewAll")}
              >
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            }
          />
          <StatCard
            label={t("overview.prescriptions")}
            value={prescriptions}
            icon={FileText}
            hint={t("overview.medicationRecords")}
            tone="cyan"
            action={
              <Link
                to="/app/records?category=Prescriptions"
                className="rounded-md p-1.5 text-slate-300 hover:bg-slate-50 hover:text-brand-600"
                aria-label={t("overview.prescriptions")}
              >
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            }
          />
          <StatCard
            label={t("overview.labReports")}
            value={bloodReports}
            icon={Droplets}
            hint={t("overview.bloodPathology")}
            tone="blue"
            action={
              <Link
                to="/app/records?category=Blood%20Reports"
                className="rounded-md p-1.5 text-slate-300 hover:bg-slate-50 hover:text-brand-600"
                aria-label={t("overview.labReports")}
              >
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            }
          />
          <StatCard
            label={t("overview.scanReports")}
            value={scans}
            icon={ScanLine}
            hint={t("overview.imaging")}
            tone="amber"
            action={
              <Link
                to="/app/records?category=Scan%20Reports"
                className="rounded-md p-1.5 text-slate-300 hover:bg-slate-50 hover:text-brand-600"
                aria-label={t("overview.scanReports")}
              >
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            }
          />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title={t("overview.recentRecords")}
            description={t("overview.recentRecordsBody")}
            action={
              <Link
                to="/app/records"
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand-700 hover:text-brand-900"
              >
                {t("common.viewAll")} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <ul className="divide-y divide-slate-100">
            {sorted.slice(0, 4).map((doc) => {
              const meta = categoryMeta[doc.category];
              const Icon = meta.icon;
              return (
                <li key={doc.id}>
                  <div className="flex items-center gap-3 px-5 py-3.5 sm:px-6">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${meta.tint}`}
                    >
                      <Icon className="h-4.5 w-4.5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-brand-800">{doc.title}</p>
                      <p className="mt-0.5 truncate text-[11.5px] text-slate-400">
                        {doc.hospital || "—"} · {formatDate(doc.date)}
                      </p>
                    </div>
                    <span className="hidden sm:block">
                      <Badge tone="outline">{t(categoryLabelKey(doc.category))}</Badge>
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setPreview(doc);
                      }}
                    >
                      {t("common.view")}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-[11.5px] text-slate-400 sm:px-6">
            <span>{t("overview.showingRecent", { total: documents.length })}</span>
          </div>
        </Card>

        <Card>
          <CardHeader
            title={t("overview.quickActions")}
            description={t("overview.quickActionsBody")}
          />
          <ul className="p-2">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <li key={action.to}>
                  <Link
                    to={action.to}
                    className="group flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-brand-50/70"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-colors group-hover:bg-white group-hover:text-brand-600 group-hover:ring-1 group-hover:ring-brand-100">
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-brand-800">{action.label}</p>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-slate-400">
                        {action.description}
                      </p>
                    </div>
                    <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-slate-300 group-hover:text-brand-400" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="border-t border-slate-100 p-4">
            <div className="rounded-xl bg-brand-800 p-4">
              <div className="flex items-center gap-2 text-white">
                <TrendingUp className="h-4 w-4 text-accent-300" />
                <p className="text-[12px] font-semibold">{t("overview.keepCurrent")}</p>
              </div>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-white/60">
                {t("overview.keepCurrentBody")}
              </p>
              <Link
                to="/app/upload"
                className="mt-3 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-accent-300 hover:text-accent-200"
              >
                {t("overview.uploadDocument")} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title={t("overview.timeline")}
            description={t("overview.timelineBody")}
            icon={
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <Stethoscope className="h-4 w-4" />
              </span>
            }
            action={
              <Link
                to="/app/history"
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand-700 hover:text-brand-900"
              >
                {t("overview.fullHistory")} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <ol className="relative px-5 py-4 sm:px-6">
            <span
              className="absolute bottom-8 left-[33px] top-8 w-px bg-slate-200 sm:left-[37px]"
              aria-hidden
            />
            {historyPreview.map((item, index) => (
              <li key={`${item.date}-${index}`} className="relative flex gap-4 pb-5 last:pb-0">
                <span className="relative z-10 mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-brand-100 bg-brand-50">
                  <span className="h-2 w-2 rounded-full bg-brand-500" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[13px] font-semibold text-brand-800">{item.type}</p>
                    <span className="text-[11px] text-slate-400">{formatDate(item.date)}</span>
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-slate-500">
                    {item.hospital} · {item.doctor}
                  </p>
                </div>
                <Link
                  to="/app/history"
                  className="shrink-0 rounded-md p-1.5 text-slate-300 hover:bg-slate-50 hover:text-brand-600"
                  aria-label={`Open ${item.type} in medical history`}
                >
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </li>
            ))}
          </ol>
        </Card>

        <Card>
          <CardHeader
            title={t("overview.activeShares")}
            description={t("overview.activeSharesBody")}
            icon={
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
                <QrCode className="h-4 w-4" />
              </span>
            }
            action={
              <Badge tone="green">{t("overview.activeCount", { count: activeGrants.length })}</Badge>
            }
          />
          <ul className="divide-y divide-slate-100">
            {activeGrants.slice(0, 2).map((grant) => (
              <li key={grant.id} className="px-5 py-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-brand-800">
                      {grant.openedBy?.name ?? t("access.notOpened")}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[11.5px] text-slate-400">
                      {grant.code}
                    </p>
                  </div>
                  <Badge tone="green" withDot>
                    {t("common.active")}
                  </Badge>
                </div>
                <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <FileText className="h-3 w-3" />{" "}
                    {t("overview.docsCount", { count: grant.records.length })}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <History className="h-3 w-3" />{" "}
                    {t("overview.viewsCount", { count: grant.openedAt ? 1 : 0 })}
                  </span>
                </div>
              </li>
            ))}
          </ul>
          <div className="border-t border-slate-100 p-4">
            <Link
              to="/app/share/access"
              className={buttonStyles({ variant: "outline", size: "sm", className: "w-full" })}
            >
              {t("overview.manageAccess")} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>
      </div>

      <SummaryCard
        title={t("summary.historyTitle")}
        buttonLabel={t("summary.historyButton")}
        retryLabel={t("summary.retry")}
        loadingLabel={t("summary.loading")}
        disclaimer={t("summary.disclaimer")}
        notReady={t("summary.notReady")}
        generate={() =>
          summarizeRecords({ mode: "history", all: true })
        }
        fetchCached={() =>
          documents.length > 0
            ? fetchCachedSummary(
                "history",
                documents.map((d) => d.id),
              )
            : Promise.resolve(null)
        }
      />

      <DocumentPreviewModal document={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
