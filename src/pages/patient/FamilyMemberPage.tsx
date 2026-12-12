import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Copy,
  Droplets,
  FileText,
  HeartPulse,
  Phone,
  Pill,
  QrCode,
  ShieldCheck,
  ShieldOff,
  TriangleAlert,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { PageHeader } from "../../components/ui/PageHeader";
import { Card, CardHeader } from "../../components/ui/Card";
import { Button, buttonStyles } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";
import { DocumentPreviewModal } from "../../components/DocumentPreviewModal";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../components/ui/Toast";
import { useI18n } from "../../i18n";
import { absoluteUrl, doctorAccessPath } from "../../lib/access";
import { categoryLabelKey, categoryMeta } from "../../lib/documentMeta";
import { formatDate, formatDateTime } from "../../lib/utils";
import type { EmergencyRow, GrantRow, RecordRow } from "../../lib/db";
import {
  familyRecordToDocument,
  fetchFamilyEmergency,
  fetchFamilyGrants,
  fetchFamilyRecords,
  listFamilyLinks,
  type FamilyLinkRow,
} from "../../lib/family";
import type { MedicalDocument } from "../../lib/types";

function activeGrant(row: GrantRow) {
  return !row.used_at && !row.revoked_at && new Date(row.expires_at).getTime() > Date.now();
}

export function FamilyMemberPage() {
  const { ownerId } = useParams();
  const { user } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const [link, setLink] = useState<FamilyLinkRow | null>(null);
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [grants, setGrants] = useState<GrantRow[]>([]);
  const [emergency, setEmergency] = useState<EmergencyRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState<MedicalDocument | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const run = async () => {
      if (!ownerId || !user) {
        if (active) setLoading(false);
        return;
      }
      try {
        const links = await listFamilyLinks();
        const accepted = links.find(
          (item) =>
            item.owner_id === ownerId &&
            item.caregiver_id === user.id &&
            item.status === "accepted",
        );
        if (!accepted) {
          if (active) setLink(null);
          return;
        }

        const [nextRecords, nextGrants, nextEmergency] = await Promise.all([
          fetchFamilyRecords(ownerId),
          fetchFamilyGrants(ownerId),
          fetchFamilyEmergency(ownerId),
        ]);
        if (active) {
          setLink(accepted);
          setRecords(nextRecords);
          setGrants(nextGrants);
          setEmergency(nextEmergency);
        }
      } catch {
        if (active) setLink(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    void run();
    return () => {
      active = false;
    };
  }, [ownerId, user]);

  const documents = useMemo(() => records.map(familyRecordToDocument), [records]);
  const activeGrants = useMemo(() => grants.filter(activeGrant), [grants]);
  const medicines = useMemo(
    () =>
      (emergency?.medicines ?? "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    [emergency],
  );

  const copyGrant = async (grant: GrantRow) => {
    try {
      await navigator.clipboard.writeText(absoluteUrl(doctorAccessPath(grant.code)));
      setCopiedId(grant.id);
      toast({ title: t("family.qrCopied"), description: t("family.qrCopiedBody") });
    } catch {
      toast({
        title: t("share.copyFailedTitle"),
        description: t("share.copyFailedBody"),
        tone: "error",
      });
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-9 w-80" />
        <Skeleton className="h-16 rounded-2xl" />
        <div className="grid gap-5 lg:grid-cols-3">
          <Skeleton className="h-64 rounded-2xl lg:col-span-2" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!link) {
    return (
      <Card className="p-8">
        <div className="mx-auto flex max-w-md flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 ring-1 ring-slate-200">
            <ShieldOff className="h-6 w-6" />
          </span>
          <h1 className="mt-3 text-[18px] font-semibold text-brand-800">
            {t("family.accessGone")}
          </h1>
          <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
            {t("family.accessGoneBody")}
          </p>
          <Link
            to="/app/family"
            className={buttonStyles({ variant: "outline", size: "md", className: "mt-4" })}
          >
            <ArrowLeft className="h-4 w-4" /> {t("family.backToFamily")}
          </Link>
        </div>
      </Card>
    );
  }

  const name = link.owner_name || link.owner_email;

  return (
    <div className="space-y-6">
      <Link
        to="/app/family"
        className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-slate-500 hover:text-brand-800"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> {t("family.backToFamily")}
      </Link>

      <PageHeader
        eyebrow={
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            {t("family.memberEyebrow")}
          </span>
        }
        title={t("family.memberTitle", { name })}
        description={t("family.memberDescription", { name })}
      />

      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-[12px] leading-relaxed text-amber-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        {t("family.readOnly")}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader
            title={t("family.emergencyTitle")}
            description={t("family.emergencyBody")}
            icon={
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                <HeartPulse className="h-4 w-4" />
              </span>
            }
            action={
              <Badge tone={emergency?.enabled ? "green" : "slate"} withDot>
                {emergency?.enabled ? t("profile.emergencyOn") : t("profile.emergencyOff")}
              </Badge>
            }
          />
          <div className="p-5">
            {!emergency?.enabled ? (
              <p className="text-[12.5px] text-slate-500">{t("family.emergencyOff")}</p>
            ) : (
              <dl className="space-y-3 text-[12.5px]">
                <div className="flex items-start gap-3">
                  <Droplets className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                  <div>
                    <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">
                      {t("family.bloodGroup")}
                    </dt>
                    <dd className="font-semibold text-brand-800">
                      {emergency.blood_group || t("family.none")}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">
                      {t("family.allergies")}
                    </dt>
                    <dd className="text-brand-800">{emergency.allergies || t("family.none")}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Pill className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                  <div>
                    <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">
                      {t("family.medicines")}
                    </dt>
                    <dd className="text-brand-800">
                      {medicines.length > 0 ? medicines.join(", ") : t("family.none")}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div>
                    <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">
                      {t("family.contact")}
                    </dt>
                    <dd className="font-semibold text-brand-800">
                      {emergency.contact_name || t("family.none")}
                    </dd>
                    <dd className="text-[12px] text-slate-500">{emergency.contact_phone}</dd>
                  </div>
                </div>
              </dl>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title={t("family.qrTitle")}
            description={t("family.qrBody")}
            icon={
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
                <QrCode className="h-4 w-4" />
              </span>
            }
            action={<Badge tone="green">{activeGrants.length}</Badge>}
          />
          <div className="p-5">
            {activeGrants.length === 0 ? (
              <p className="text-[12.5px] text-slate-500">{t("family.noQr")}</p>
            ) : (
              <div className="space-y-4">
                {activeGrants.map((grant) => (
                  <div
                    key={grant.id}
                    className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 sm:flex-row"
                  >
                    <div className="rounded-lg border border-slate-200 bg-white p-1.5">
                      <QRCodeSVG
                        value={absoluteUrl(doctorAccessPath(grant.code))}
                        size={84}
                        fgColor="#1e1b4b"
                        level="M"
                      />
                    </div>
                    <div className="min-w-0 flex-1 text-center sm:text-left">
                      <p className="font-mono text-[18px] font-semibold tracking-[0.2em] text-brand-800">
                        {grant.code}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {t("family.qrExpires", { date: formatDateTime(grant.expires_at) })}
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-2"
                        onClick={() => void copyGrant(grant)}
                      >
                        {copiedId === grant.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedId === grant.id ? t("family.qrCopied") : t("family.copyQr")}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title={t("family.recordsTitle")}
          description={t("family.recordsBody")}
          icon={
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <FileText className="h-4 w-4" />
            </span>
          }
          action={<Badge tone="blue">{documents.length}</Badge>}
        />
        {documents.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={FileText}
              compact
              title={t("family.noRecords")}
              description={t("family.recordsBody")}
            />
          </div>
        ) : (
          <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
            {documents.map((doc) => {
              const meta = categoryMeta[doc.category];
              const Icon = meta.icon;
              return (
                <div
                  key={doc.id}
                  className="flex flex-col rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ring-inset ${meta.tint}`}
                    >
                      <Icon className="h-4.5 w-4.5" aria-hidden />
                    </span>
                    <Badge tone="outline">{doc.fileKind}</Badge>
                  </div>
                  <h3 className="mt-3 line-clamp-2 min-h-[36px] text-[13.5px] font-semibold leading-snug text-brand-800">
                    {doc.title}
                  </h3>
                  <p className="mt-1 truncate text-[11.5px] text-slate-500">
                    {doc.hospital || "—"}
                  </p>
                  <div className="mt-2">
                    <Badge tone="blue">{t(categoryLabelKey(doc.category))}</Badge>
                  </div>
                  <p className="mt-3 text-[11px] text-slate-400">{formatDate(doc.date)}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3 w-full"
                    onClick={() => setPreview(doc)}
                  >
                    {t("records.viewDocument")}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <DocumentPreviewModal
        document={preview}
        onClose={() => setPreview(null)}
        readOnly
      />
    </div>
  );
}
