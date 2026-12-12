import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  Clock,
  Mail,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { PageHeader } from "../../components/ui/PageHeader";
import { Card, CardHeader } from "../../components/ui/Card";
import { Button, buttonStyles } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Input } from "../../components/ui/Input";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../components/ui/Toast";
import { useI18n } from "../../i18n";
import {
  inviteFamilyMember,
  listFamilyLinks,
  respondFamilyLink,
  revokeFamilyLink,
  type FamilyLinkRow,
} from "../../lib/family";

type Notice = { tone: "success" | "error"; text: string } | null;

function stateBadge(status: FamilyLinkRow["status"]) {
  if (status === "accepted") return { tone: "green" as const, key: "family.accepted" as const };
  if (status === "pending") return { tone: "amber" as const, key: "family.waiting" as const };
  return { tone: "slate" as const, key: "family.removed" as const };
}

export function FamilyPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [links, setLinks] = useState<FamilyLinkRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  const load = useCallback(async () => {
    try {
      setLinks(await listFamilyLinks());
      setNotice(null);
    } catch {
      setNotice({ tone: "error", text: t("family.errorLoad") });
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const userId = user?.id ?? "";
  const incoming = useMemo(
    () => links.filter((link) => link.caregiver_id === userId && link.status === "pending"),
    [links, userId],
  );
  const myLinks = useMemo(
    () => links.filter((link) => link.owner_id === userId),
    [links, userId],
  );
  const supported = useMemo(
    () => links.filter((link) => link.caregiver_id === userId && link.status === "accepted"),
    [links, userId],
  );

  const sendInvite = async (event: FormEvent) => {
    event.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!clean.includes("@")) {
      setNotice({ tone: "error", text: t("auth.loginErrorEmail") });
      return;
    }

    setBusy(true);
    setNotice(null);
    try {
      const result = await inviteFamilyMember(clean);
      if (result.status === "ok") {
        setEmail("");
        setNotice({ tone: "success", text: t("family.inviteSuccess") });
        await load();
      } else if (result.status === "not_found") {
        setNotice({ tone: "error", text: t("family.inviteNotFound") });
      } else if (result.status === "self") {
        setNotice({ tone: "error", text: t("family.inviteSelf") });
      } else if (result.status === "duplicate") {
        setNotice({ tone: "error", text: t("family.inviteDuplicate") });
      } else {
        setNotice({ tone: "error", text: t("family.inviteFailed") });
      }
    } catch {
      setNotice({ tone: "error", text: t("family.inviteFailed") });
    } finally {
      setBusy(false);
    }
  };

  const respond = async (id: string, accept: boolean) => {
    setBusyId(id);
    try {
      const result = await respondFamilyLink(id, accept);
      if (result.status === "ok") {
        await load();
        toast({
          title: accept ? t("family.accepted") : t("family.removed"),
          tone: accept ? "success" : "info",
        });
      } else {
        setNotice({ tone: "error", text: t("family.errorAction") });
      }
    } catch {
      setNotice({ tone: "error", text: t("family.errorAction") });
    } finally {
      setBusyId(null);
    }
  };

  const revoke = async (id: string) => {
    setBusyId(id);
    try {
      const result = await revokeFamilyLink(id);
      if (result.status === "ok") {
        await load();
        toast({
          title: t("family.revokedToast"),
          description: t("family.revokedToastBody"),
          tone: "success",
        });
      } else {
        setNotice({ tone: "error", text: t("family.errorAction") });
      }
    } catch {
      setNotice({ tone: "error", text: t("family.errorAction") });
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-72" />
          <Skeleton className="h-4 w-96" />
        </div>
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-56 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            {t("family.eyebrow")}
          </span>
        }
        title={t("family.title")}
        description={t("family.description")}
      />

      <Card className="p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
            <UserPlus className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-[15px] font-semibold text-brand-800">{t("family.addTitle")}</h2>
            <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-slate-500">
              {t("family.addBody")}
            </p>
          </div>
        </div>

        <form onSubmit={sendInvite} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label={t("family.emailLabel")}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={t("family.emailPlaceholder")}
              leadingIcon={<Mail className="h-4 w-4" />}
            />
          </div>
          <Button type="submit" disabled={busy || !email.trim()} className="sm:mb-[1px]">
            <UserPlus className="h-4 w-4" />
            {busy ? t("family.inviting") : t("family.invite")}
          </Button>
        </form>

        {notice && (
          <p
            className={
              notice.tone === "success"
                ? "mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] font-medium text-emerald-800"
                : "mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] font-medium text-rose-700"
            }
          >
            {notice.text}
          </p>
        )}
      </Card>

      {incoming.length > 0 && (
        <Card>
          <CardHeader
            title={t("family.incomingTitle")}
            description={t("family.incomingBody")}
            icon={
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <Clock className="h-4 w-4" />
              </span>
            }
            action={<Badge tone="amber">{incoming.length}</Badge>}
          />
          <ul className="divide-y divide-slate-100">
            {incoming.map((link) => (
              <li
                key={link.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="min-w-0">
                  <p className="text-[13.5px] font-semibold text-brand-800">
                    {t("family.incomingOne", {
                      name: link.owner_name || link.owner_email,
                    })}
                  </p>
                  <p className="mt-0.5 truncate text-[11.5px] text-slate-400">
                    {link.owner_email}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button
                    size="sm"
                    disabled={busyId === link.id}
                    onClick={() => void respond(link.id, true)}
                  >
                    <Check className="h-3.5 w-3.5" /> {t("family.accept")}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busyId === link.id}
                    onClick={() => void respond(link.id, false)}
                  >
                    <X className="h-3.5 w-3.5" /> {t("family.decline")}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <CardHeader
          title={t("family.myFamilyTitle")}
          description={t("family.myFamilyBody")}
          icon={
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <Users className="h-4 w-4" />
            </span>
          }
          action={<Badge tone="slate">{myLinks.length}</Badge>}
        />
        {myLinks.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={Users}
              compact
              title={t("family.emptyTitle")}
              description={t("family.emptyBody")}
            />
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {myLinks.map((link) => {
              const badge = stateBadge(link.status);
              return (
                <li
                  key={link.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-[13.5px] font-semibold text-brand-800">
                        {link.caregiver_name || link.caregiver_email}
                      </p>
                      <Badge tone={badge.tone} withDot>
                        {t(badge.key)}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-[11.5px] text-slate-400">
                      {link.caregiver_email}
                    </p>
                    <p className="mt-1 text-[12px] text-slate-500">
                      {link.status === "accepted"
                        ? t("family.acceptedBy", {
                            name: link.caregiver_name || link.caregiver_email,
                          })
                        : link.status === "pending"
                          ? t("family.waitingFor", {
                              name: link.caregiver_name || link.caregiver_email,
                            })
                          : t("family.removed")}
                    </p>
                  </div>
                  {link.status !== "revoked" && (
                    <Button
                      variant="dangerSoft"
                      size="sm"
                      disabled={busyId === link.id}
                      onClick={() => void revoke(link.id)}
                    >
                      {t("family.revoke")}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader
          title={t("family.supportedTitle")}
          description={t("family.supportedBody")}
          icon={
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
              <ShieldCheck className="h-4 w-4" />
            </span>
          }
          action={<Badge tone="green">{supported.length}</Badge>}
        />
        {supported.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={ShieldCheck}
              compact
              title={t("family.emptyTitle")}
              description={t("family.emptyBody")}
            />
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {supported.map((link) => (
              <li
                key={link.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-semibold text-brand-800">
                    {link.owner_name || link.owner_email}
                  </p>
                  <p className="mt-0.5 truncate text-[11.5px] text-slate-400">
                    {link.owner_email}
                  </p>
                </div>
                <Link
                  to={`/app/family/${link.owner_id}`}
                  className={buttonStyles({ variant: "outline", size: "sm" })}
                >
                  {t("family.viewRecords")}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
