import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Clock,
  Eye,
  FileText,
  HeartPulse,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Timer,
  UserRound,
} from "lucide-react";
import { PageHeader } from "../../components/ui/PageHeader";
import { Card } from "../../components/ui/Card";
import { buttonStyles } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { useAppData } from "../../context/DataContext";
import { useI18n, type TranslationKey } from "../../i18n";
import { grantStatus, type AccessGrant, type DoctorIdentity } from "../../lib/access";
import { sectionLabelKey, type SectionId } from "../../lib/extract";
import { cn, formatDateTime } from "../../lib/utils";
import type { EventRow } from "../../lib/db";

type ActivityKind = "created" | "opened" | "revoked" | "expired" | "emergency" | "refused";
type RefusalReason = "expired" | "used" | "revoked";

interface ActivityEvent {
  id: string;
  kind: ActivityKind;
  at: string;
  doctor?: DoctorIdentity;
  records: Array<{ id: string; title: string }>;
  sections: SectionId[];
  refusal?: RefusalReason;
}

const KIND_META: Record<
  ActivityKind,
  { icon: typeof Eye; tint: string; labelKey: TranslationKey }
> = {
  created: {
    icon: KeyRound,
    tint: "bg-brand-50 text-brand-600 ring-brand-100",
    labelKey: "activity.created",
  },
  opened: {
    icon: Eye,
    tint: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    labelKey: "activity.opened",
  },
  revoked: {
    icon: ShieldOff,
    tint: "bg-rose-50 text-rose-600 ring-rose-100",
    labelKey: "activity.revoked",
  },
  expired: {
    icon: Timer,
    tint: "bg-slate-100 text-slate-500 ring-slate-200",
    labelKey: "activity.expired",
  },
  emergency: {
    icon: HeartPulse,
    tint: "bg-amber-50 text-amber-700 ring-amber-100",
    labelKey: "activity.emergency",
  },
  refused: {
    icon: ShieldAlert,
    tint: "bg-rose-50 text-rose-600 ring-rose-100",
    labelKey: "activity.refused",
  },
};

function expiredEvent(grant: AccessGrant): ActivityEvent {
  return {
    id: `expired-${grant.id}`,
    kind: "expired",
    at: grant.expiresAt,
    records: grant.records.map((record) => ({ id: record.id, title: record.title })),
    sections: grant.sectionIds,
  };
}

function kindFor(action: string): ActivityKind {
  if (action === "opened") return "opened";
  if (action === "removed" || action === "revoked") return "revoked";
  if (action === "expired") return "expired";
  if (action === "emergency_view") return "emergency";
  if (action.startsWith("refused_")) return "refused";
  return "created";
}

function refusalFor(action: string): RefusalReason | undefined {
  if (action === "refused_expired") return "expired";
  if (action === "refused_used") return "used";
  if (action === "refused_revoked") return "revoked";
  return undefined;
}

export function ActivityPage() {
  const { grants, events: rows, records } = useAppData();
  const { t } = useI18n();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 20000);
    return () => window.clearInterval(timer);
  }, []);

  const events = useMemo<ActivityEvent[]>(() => {
    const fromRows = rows.map((row: EventRow) => {
      const shared = records.filter((record) => row.record_ids?.includes(record.id));
      const grant = grants.find((item) => item.id === row.grant_id);
      return {
        id: row.id,
        kind: kindFor(row.action),
        at: row.at,
        doctor: row.doctor_name
          ? { name: row.doctor_name, registration: row.doctor_reg_no ?? "" }
          : undefined,
        records: shared.map((record) => ({ id: record.id, title: record.title })),
        sections: grant?.sectionIds ?? [],
        refusal: refusalFor(row.action),
      };
    });

    // A link that ran out of time has no row in access_events. Build the entry here.
    const fromExpiry = grants
      .filter(
        (grant) =>
          !grant.openedAt &&
          !grant.revokedAt &&
          new Date(grant.expiresAt).getTime() <= now,
      )
      .map(expiredEvent);

    return [...fromRows, ...fromExpiry].sort(
      (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
    );
  }, [grants, now, records, rows]);

  const openedCount = grants.filter((grant) => grant.openedAt).length;
  const activeCount = grants.filter((grant) => grantStatus(grant) === "active").length;
  const emergencyViews = events.filter((event) => event.kind === "emergency").length;

  const describe = (event: ActivityEvent) => {
    switch (event.kind) {
      case "created":
        return t(
          event.records.length === 1 ? "activity.createdBodyOne" : "activity.createdBody",
          { count: event.records.length },
        );
      case "opened":
        return t(
          event.records.length === 1 ? "activity.openedBodyOne" : "activity.openedBody",
          {
            name: event.doctor?.name ?? t("activity.someone"),
            count: event.records.length,
          },
        );
      case "revoked":
        return t("activity.revokedBody");
      case "expired":
        return t("activity.expiredBody");
      case "emergency":
        return t("activity.emergencyBody");
      case "refused":
        if (event.refusal === "expired") return t("activity.refusedExpiredBody");
        if (event.refusal === "used") return t("activity.refusedUsedBody");
        return t("activity.refusedRevokedBody");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            {t("activity.eyebrow")}
          </span>
        }
        title={t("activity.title")}
        description={t("activity.description")}
        actions={
          <Link to="/app/share/access" className={buttonStyles({ variant: "outline", size: "md" })}>
            {t("activity.newLink")} <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      <div className="grid grid-cols-3 gap-3">
        <Card className="p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
            {t("activity.statOpened")}
          </p>
          <p className="mt-1 text-[22px] font-semibold text-brand-800">{openedCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
            {t("activity.statActive")}
          </p>
          <p className="mt-1 text-[22px] font-semibold text-brand-800">{activeCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
            {t("activity.statEmergency")}
          </p>
          <p className="mt-1 text-[22px] font-semibold text-brand-800">{emergencyViews}</p>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
          <p className="text-[13px] font-semibold text-brand-800">{t("activity.timeline")}</p>
          <Badge tone="outline">{t("activity.events", { count: events.length })}</Badge>
        </div>

        {events.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={ShieldCheck}
              compact
              title={t("activity.empty")}
              description={t("activity.emptyBody")}
            />
          </div>
        ) : (
          <ol className="divide-y divide-slate-100">
            {events.map((event) => {
              const meta = KIND_META[event.kind];
              const Icon = meta.icon;
              return (
                <li key={event.id} className="flex gap-3 px-4 py-4 sm:px-5">
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset",
                      meta.tint,
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <p className="text-[13px] font-semibold text-brand-800">
                        {t(meta.labelKey)}
                      </p>
                      <p className="text-[11px] text-slate-400">{formatDateTime(event.at)}</p>
                    </div>

                    <p className="mt-0.5 text-[12px] leading-relaxed text-slate-600">
                      {describe(event)}
                    </p>

                    {event.doctor && (
                      <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                        <UserRound className="h-3 w-3 text-slate-400" />
                        {t("activity.registration", { value: event.doctor.registration })}
                      </p>
                    )}

                    {event.sections.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {event.sections.map((section) => (
                          <span
                            key={section}
                            className="rounded-md border border-brand-100 bg-brand-50 px-1.5 py-0.5 text-[10px] font-medium text-brand-700"
                          >
                            {t(sectionLabelKey(section))}
                          </span>
                        ))}
                      </div>
                    )}

                    {event.kind === "opened" && event.records.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {event.records.slice(0, 3).map((record) => (
                          <span
                            key={record.id}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500"
                          >
                            <FileText className="h-2.5 w-2.5" /> {record.title}
                          </span>
                        ))}
                        {event.records.length > 3 && (
                          <span className="px-1 py-0.5 text-[10px] text-slate-400">
                            {t("share.more", { count: event.records.length - 3 })}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Card>

      <p className="flex items-start gap-2 px-1 text-[11px] leading-relaxed text-slate-400">
        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        {t("activity.footnote")}
      </p>
    </div>
  );
}
