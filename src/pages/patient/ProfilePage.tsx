import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  BadgeCheck,
  CalendarDays,
  Camera,
  Check,
  Droplets,
  ExternalLink,
  HeartPulse,
  Hospital,
  IdCard,
  Mail,
  Phone,
  Pill,
  Save,
  ShieldCheck,
  TriangleAlert,
  UserRound,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { PageHeader } from "../../components/ui/PageHeader";
import { Card, CardHeader } from "../../components/ui/Card";
import { Button, buttonStyles } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Avatar } from "../../components/ui/Avatar";
import { Input } from "../../components/ui/Input";
import { Switch } from "../../components/ui/Switch";
import { useAuth } from "../../context/AuthContext";
import { useAppData } from "../../context/DataContext";
import { absoluteUrl, emergencyPath } from "../../lib/access";
import { useI18n } from "../../i18n";
import { useToast } from "../../components/ui/Toast";
import { formatDate } from "../../lib/utils";

export function ProfilePage() {
  const { profile: row, saveProfile } = useAuth();
  const { profile, emergency, updateEmergency } = useAppData();
  const { toast } = useToast();
  const { t } = useI18n();

  const [fullName, setFullName] = useState(row?.full_name ?? "");
  const [phone, setPhone] = useState(row?.phone ?? "");
  const [abhaNumber, setAbhaNumber] = useState(row?.abha_number ?? "");
  const [errors, setErrors] = useState<{ fullName?: string; phone?: string; abha?: string }>({});
  const [saving, setSaving] = useState(false);

  const [bloodGroup, setBloodGroup] = useState(emergency.bloodGroup);
  const [allergies, setAllergies] = useState(emergency.allergies);
  const [medicines, setMedicines] = useState(emergency.medicines.join(", "));
  const [contactName, setContactName] = useState(emergency.contactName);
  const [contactPhone, setContactPhone] = useState(emergency.contactPhone);
  const [savingCard, setSavingCard] = useState(false);

  useEffect(() => {
    setFullName(row?.full_name ?? "");
    setPhone(row?.phone ?? "");
    setAbhaNumber(row?.abha_number ?? "");
  }, [row]);

  useEffect(() => {
    setBloodGroup(emergency.bloodGroup);
    setAllergies(emergency.allergies);
    setMedicines(emergency.medicines.join(", "));
    setContactName(emergency.contactName);
    setContactPhone(emergency.contactPhone);
  }, [emergency]);

  const dirty =
    fullName !== (row?.full_name ?? "") ||
    phone !== (row?.phone ?? "") ||
    abhaNumber !== (row?.abha_number ?? "");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: typeof errors = {};
    if (fullName.trim().length < 3) nextErrors.fullName = t("profile.errorName");
    if (phone.replace(/\D/g, "").length < 8) nextErrors.phone = t("profile.errorPhone");
    if (abhaNumber.trim() && abhaNumber.replace(/\D/g, "").length !== 14)
      nextErrors.abha = t("onboarding.abhaError");
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    const result = await saveProfile({ fullName, phone, abhaNumber });
    setSaving(false);

    if (result === "abha_taken") {
      setErrors({ abha: t("onboarding.abhaTaken") });
      return;
    }
    if (result) {
      toast({ title: t("profile.saveFailed"), tone: "error" });
      return;
    }
    toast({
      title: t("profile.savedTitle"),
      description: t("profile.savedBody"),
      tone: "success",
    });
  };

  const toggleCard = async (enabled: boolean) => {
    try {
      await updateEmergency({ enabled });
    } catch {
      toast({ title: t("profile.saveFailed"), tone: "error" });
    }
  };

  const saveCard = async () => {
    setSavingCard(true);
    try {
      await updateEmergency({
        bloodGroup: bloodGroup.trim(),
        allergies: allergies.trim(),
        medicines: medicines
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        contactName: contactName.trim(),
        contactPhone: contactPhone.trim(),
      });
      toast({
        title: t("profile.emergencySavedTitle"),
        description: t("profile.emergencySavedBody"),
        tone: "success",
      });
    } catch {
      toast({ title: t("profile.saveFailed"), tone: "error" });
    } finally {
      setSavingCard(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            {t("profile.eyebrow")}
          </span>
        }
        title={t("profile.title")}
        description={t("profile.description")}
        actions={
          <Link to="/app/settings" className={buttonStyles({ variant: "outline", size: "md" })}>
            {t("profile.privacySettings")}
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="min-w-0 space-y-5">
          <Card className="overflow-hidden">
            <div className="h-24 bg-brand-800">
              <div className="grid-lines h-full w-full opacity-20" aria-hidden />
            </div>
            <div className="px-5 pb-5">
              <div className="-mt-9 flex items-end justify-between">
                <div className="rounded-full border-4 border-white bg-white">
                  <div className="relative">
                    <Avatar name={profile.name} size="2xl" />
                    <button
                      type="button"
                      onClick={() =>
                        toast({
                          title: t("profile.photoDisabledTitle"),
                          description: t("profile.photoDisabledBody"),
                        })
                      }
                      aria-label={t("profile.changePhoto")}
                      className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-brand-800 text-white shadow-sm hover:bg-brand-900"
                    >
                      <Camera className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <Badge tone="green" withDot>
                  {t("profile.verified")}
                </Badge>
              </div>

              <h2 className="mt-3 break-words text-[18px] font-semibold text-brand-800">
                {profile.name}
              </h2>
              <p className="mt-0.5 text-[12px] text-slate-500">{profile.patientId}</p>

              <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 text-[12px]">
                <p className="flex items-center gap-2 text-slate-600">
                  <Mail className="h-3.5 w-3.5 text-slate-400" /> {profile.email}
                </p>
                <p className="flex items-center gap-2 text-slate-600">
                  <Phone className="h-3.5 w-3.5 text-slate-400" /> {profile.phone}
                </p>
                <p className="flex items-center gap-2 text-slate-600">
                  <CalendarDays className="h-3.5 w-3.5 text-slate-400" />{" "}
                  {t("profile.memberSince")} {formatDate(profile.memberSince)}
                </p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
                <div className="rounded-lg bg-slate-50 px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wide text-slate-400">
                    {t("profile.bloodGroup")}
                  </p>
                  <p className="mt-0.5 text-[12.5px] font-semibold text-brand-800">
                    {emergency.bloodGroup || "—"}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wide text-slate-400">
                    {t("profile.abha")}
                  </p>
                  <p className="mt-0.5 truncate text-[12.5px] font-semibold text-brand-800">
                    {row?.abha_number || "—"}
                  </p>
                </div>
              </div>

              <p className="mt-4 flex items-start gap-2 text-[10.5px] leading-relaxed text-slate-400">
                <Camera className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {t("profile.photoNote")}
              </p>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-50 text-accent-600 ring-1 ring-accent-100">
                <ShieldCheck className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-[13px] font-semibold text-brand-800">
                  {t("profile.staysYours")}
                </p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
                  {t("profile.staysYoursBody")}
                </p>
                <Link
                  to="/app/settings"
                  className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-600 hover:text-brand-800"
                >
                  {t("profile.reviewPrivacy")} <BadgeCheck className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title={t("profile.emergencyCardTitle")}
              description={t("profile.emergencyCardBody")}
              icon={
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                  <HeartPulse className="h-4 w-4" />
                </span>
              }
              action={
                <Badge tone={emergency.enabled ? "green" : "slate"} withDot>
                  {emergency.enabled ? t("profile.emergencyOn") : t("profile.emergencyOff")}
                </Badge>
              }
            />
            <div className="p-5">
              <Switch
                checked={emergency.enabled}
                onChange={(next) => void toggleCard(next)}
                label={t("profile.emergencyToggle")}
                description={t("profile.emergencyToggleBody")}
              />

              {emergency.enabled && emergency.token && (
                <div className="mt-3 flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row">
                  <div className="rounded-lg border border-slate-200 bg-white p-2">
                    <QRCodeSVG
                      value={absoluteUrl(emergencyPath(emergency.token))}
                      size={104}
                      fgColor="#0E4A32"
                      level="M"
                    />
                  </div>
                  <div className="min-w-0 flex-1 text-center sm:text-left">
                    <p className="text-[12px] font-semibold text-brand-800">
                      {t("profile.emergencyQrTitle")}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                      {t("profile.emergencyQrBody")}
                    </p>
                    <Link
                      to={emergencyPath(emergency.token)}
                      className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-600 hover:text-brand-800"
                    >
                      {t("profile.emergencyOpen")} <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              )}

              <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                  {t("profile.emergencyDetails")}
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label={t("profile.bloodGroup")}
                    value={bloodGroup}
                    onChange={(event) => setBloodGroup(event.target.value)}
                    leadingIcon={<Droplets className="h-4 w-4" />}
                  />
                  <Input
                    label={t("profile.contactName")}
                    value={contactName}
                    onChange={(event) => setContactName(event.target.value)}
                    leadingIcon={<UserRound className="h-4 w-4" />}
                  />
                </div>
                <Input
                  label={t("profile.allergies")}
                  value={allergies}
                  onChange={(event) => setAllergies(event.target.value)}
                  leadingIcon={<TriangleAlert className="h-4 w-4" />}
                />
                <Input
                  label={t("profile.medicines")}
                  value={medicines}
                  onChange={(event) => setMedicines(event.target.value)}
                  hint={t("profile.medicinesHint")}
                  leadingIcon={<Pill className="h-4 w-4" />}
                />
                <Input
                  label={t("profile.contactPhone")}
                  type="tel"
                  value={contactPhone}
                  onChange={(event) => setContactPhone(event.target.value)}
                  leadingIcon={<Phone className="h-4 w-4" />}
                />
                <Button variant="outline" onClick={() => void saveCard()} disabled={savingCard}>
                  <Save className="h-4 w-4" /> {t("profile.saveEmergency")}
                </Button>
              </div>

              <p className="mt-3 text-[10.5px] leading-relaxed text-slate-400">
                {t("profile.emergencyNote")}
              </p>
            </div>
          </Card>
        </div>

        <Card>
          <CardHeader
            title={t("profile.personalInfo")}
            description={t("profile.personalInfoBody")}
            icon={
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <UserRound className="h-4 w-4" />
              </span>
            }
            action={
              <Badge tone={dirty ? "amber" : "green"}>
                {dirty ? t("profile.notSaved") : t("profile.savedLocally")}
              </Badge>
            }
          />
          <form onSubmit={submit} noValidate>
            <div className="space-y-5 p-5 sm:p-6">
              <Input
                label={t("profile.name")}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                error={errors.fullName}
                leadingIcon={<UserRound className="h-4 w-4" />}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label={t("profile.email")}
                  type="email"
                  value={profile.email}
                  readOnly
                  hint={t("profile.emailHint")}
                  leadingIcon={<Mail className="h-4 w-4" />}
                />
                <Input
                  label={t("profile.phone")}
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  error={errors.phone}
                  leadingIcon={<Phone className="h-4 w-4" />}
                />
              </div>

              <Input
                label={t("profile.abha")}
                value={abhaNumber}
                onChange={(event) => setAbhaNumber(event.target.value)}
                error={errors.abha}
                hint={t("onboarding.abhaHint")}
                leadingIcon={<IdCard className="h-4 w-4" />}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label={t("profile.patientId")}
                  value={profile.patientId}
                  readOnly
                  hint={t("profile.readOnlyHint")}
                  leadingIcon={<Hospital className="h-4 w-4" />}
                />
                <Input
                  label={t("profile.memberSince")}
                  value={formatDate(profile.memberSince)}
                  readOnly
                  hint={t("profile.createdHint")}
                  leadingIcon={<CalendarDays className="h-4 w-4" />}
                />
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-[11px] text-slate-400">
                {dirty ? t("profile.unsaved") : t("profile.savedLocally")}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setFullName(row?.full_name ?? "");
                    setPhone(row?.phone ?? "");
                    setAbhaNumber(row?.abha_number ?? "");
                    setErrors({});
                  }}
                  disabled={!dirty}
                >
                  {t("common.cancel")}
                </Button>
                <Button type="submit" disabled={!dirty || saving}>
                  <Save className="h-4 w-4" /> {t("common.saveChanges")}
                </Button>
              </div>
            </div>
          </form>
        </Card>
      </div>

      <p className="flex items-center gap-2 text-[11.5px] text-slate-400">
        <Check className="h-3.5 w-3.5" />
        {t("profile.footnote")}
      </p>
    </div>
  );
}
