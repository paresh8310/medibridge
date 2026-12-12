import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  CheckCircle2,
  Globe2,
  KeyRound,
  Lock,
  MonitorSmartphone,
  RotateCcw,
  Save,
  ShieldCheck,
  Smartphone,
  UserRound,
} from "lucide-react";
import { PageHeader } from "../../components/ui/PageHeader";
import { Card, CardHeader } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Switch } from "../../components/ui/Switch";
import { Tabs } from "../../components/ui/Tabs";
import { useToast } from "../../components/ui/Toast";
import { useAppData } from "../../context/DataContext";
import { supabase } from "../../lib/supabase";
import { LOCALES, LOCALE_META, useI18n, type Locale } from "../../i18n";

const DEFAULT_PRIVACY = {
  requireApproval: true,
  allowRequests: true,
  includeProfile: false,
  alertOnAccess: true,
  defaultDuration: "7d",
};

const DEFAULT_NOTIFICATIONS = {
  email: true,
  sms: false,
  push: true,
  shareAlerts: true,
  weeklyDigest: true,
  digestTime: "monday",
};

export function SettingsPage() {
  const { t, locale, setLocale } = useI18n();
  const { profile } = useAppData();
  const { toast } = useToast();
  const [tab, setTab] = useState("account");
  const [dateFormat, setDateFormat] = useState("dmy");
  const [privacy, setPrivacy] = useState(DEFAULT_PRIVACY);
  const [notifications, setNotifications] = useState(DEFAULT_NOTIFICATIONS);

  const TABS = [
    { value: "account", label: t("settings.tabAccount"), icon: UserRound },
    { value: "privacy", label: t("settings.tabPrivacy"), icon: ShieldCheck },
    { value: "notifications", label: t("settings.tabNotifications"), icon: Bell },
  ];

  const sendResetLink = async () => {
    if (!profile.email) return;
    const { error } = await supabase.auth.resetPasswordForEmail(profile.email, {
      redirectTo: `${window.location.origin}/login`,
    });
    toast(
      error
        ? {
            title: t("settings.changePasswordToast"),
            description: error.message,
            tone: "error",
          }
        : {
            title: t("settings.changePasswordToast"),
            description: t("settings.changePasswordToastBody"),
            tone: "success",
          },
    );
  };

  const save = (section: string) => {
    toast({
      title: t("settings.savedTitle", { section }),
      description: t("settings.savedBody"),
      tone: "success",
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              {t("settings.eyebrow")}
            </span>
          </>
        }
        title={t("settings.title")}
        description={t("settings.description")}
      />

      <div className="grid gap-5 lg:grid-cols-[220px_1fr] lg:items-start">
        <div className="lg:sticky lg:top-24">
          <Tabs
            items={TABS}
            value={tab}
            onChange={setTab}
            ariaLabel={t("settings.eyebrow")}
            className="flex-wrap lg:flex-col lg:overflow-visible"
          />
          <div className="mt-4 hidden rounded-xl border border-slate-200 bg-white p-4 lg:block">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
              {t("settings.signedInAs")}
            </p>
            <p className="mt-1.5 truncate text-[12.5px] font-semibold text-brand-800">
              {profile.name}
            </p>
            <p className="truncate text-[11px] text-slate-400">{profile.email}</p>
            <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400">
              <Lock className="h-3 w-3" /> {t("settings.secureSession")}
            </div>
          </div>
        </div>

        <div className="min-w-0">
          {tab === "account" && (
            <div className="space-y-5">
              <Card>
                <CardHeader
                  title={t("settings.accountDetails")}
                  description={t("settings.accountDetailsBody")}
                  icon={
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                      <UserRound className="h-4 w-4" />
                    </span>
                  }
                />
                <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
                  <Input label={t("settings.patientId")} value={profile.patientId} readOnly />
                  <Input label={t("settings.registeredEmail")} value={profile.email} readOnly />
                  <Input label={t("settings.phoneNumber")} value={profile.phone} readOnly />
                  <Input
                    label={t("settings.accountType")}
                    value={t("settings.patientAccount")}
                    readOnly
                  />
                </div>
                <div className="border-t border-slate-100 px-5 py-3 text-[11.5px] text-slate-400 sm:px-6">
                  {t("settings.editProfilePrefix")}{" "}
                  <Link to="/app/profile" className="font-semibold text-brand-600 hover:text-brand-800">
                    {t("settings.profilePage")}
                  </Link>
                  .
                </div>
              </Card>

              <Card>
                <CardHeader
                  title={t("settings.passwordSecurity")}
                  description={t("settings.passwordSecurityBody")}
                  icon={
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                      <KeyRound className="h-4 w-4" />
                    </span>
                  }
                />
                <div className="divide-y divide-slate-100">
                  <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                    <div>
                      <p className="text-[13px] font-medium text-brand-800">
                        {t("settings.password")}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-slate-400">
                        {t("settings.passwordChanged")}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void sendResetLink()}
                    >
                      {t("settings.changePassword")}
                    </Button>
                  </div>
                  <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                    <div className="flex items-start gap-3">
                      <MonitorSmartphone className="mt-0.5 h-4 w-4 text-slate-400" />
                      <div>
                        <p className="text-[13px] font-medium text-brand-800">
                          {t("settings.twoFactor")}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-slate-400">
                          {t("settings.twoFactorBody")}
                        </p>
                      </div>
                    </div>
                    <Badge tone="slate">{t("common.planned")}</Badge>
                  </div>
                  <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                    <div>
                      <p className="text-[13px] font-medium text-brand-800">
                        {t("settings.activeSessions")}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-slate-400">
                        {t("settings.activeSessionsBody")}
                      </p>
                    </div>
                    <Badge tone="green" withDot>
                      {t("settings.currentDevice")}
                    </Badge>
                  </div>
                </div>
              </Card>

              <Card>
                <CardHeader
                  title={t("settings.display")}
                  description={t("settings.displayBody")}
                  icon={
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                      <Globe2 className="h-4 w-4" />
                    </span>
                  }
                />
                <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
                  <Select
                    label={t("settings.language")}
                    value={locale}
                    onChange={(event) => {
                      setLocale(event.target.value as Locale);
                    }}
                    options={LOCALES.map((item) => ({
                      value: item,
                      label: LOCALE_META[item].native,
                    }))}
                    hint={t("settings.languageHint")}
                  />
                  <Select
                    label={t("settings.dateFormat")}
                    value={dateFormat}
                    onChange={(event) => setDateFormat(event.target.value)}
                    options={[
                      { value: "dmy", label: "18 Nov 2026" },
                      { value: "mdy", label: "Nov 18, 2026" },
                      { value: "iso", label: "2026-11-18" },
                    ]}
                    hint={t("settings.dateFormatHint")}
                  />
                </div>
                <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/50 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setLocale("en");
                      setDateFormat("dmy");
                    }}
                  >
                    <RotateCcw className="h-4 w-4" /> {t("common.reset")}
                  </Button>
                  <Button onClick={() => save(t("settings.account"))}>
                    <Save className="h-4 w-4" /> {t("common.saveChanges")}
                  </Button>
                </div>
              </Card>
            </div>
          )}

          {tab === "privacy" && (
            <div className="space-y-5">
              <Card>
                <CardHeader
                  title={t("settings.sharing")}
                  description={t("settings.sharingBody")}
                  icon={
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
                      <ShieldCheck className="h-4 w-4" />
                    </span>
                  }
                />
                <div className="divide-y divide-slate-100 px-5 sm:px-6">
                  <Switch
                    id="require-approval"
                    label={t("settings.requireApproval")}
                    description={t("settings.requireApprovalBody")}
                    checked={privacy.requireApproval}
                    onChange={(checked) => setPrivacy({ ...privacy, requireApproval: checked })}
                  />
                  <Switch
                    id="allow-requests"
                    label={t("settings.allowRequests")}
                    description={t("settings.allowRequestsBody")}
                    checked={privacy.allowRequests}
                    onChange={(checked) => setPrivacy({ ...privacy, allowRequests: checked })}
                  />
                  <Switch
                    id="include-profile"
                    label={t("settings.includeProfile")}
                    description={t("settings.includeProfileBody")}
                    checked={privacy.includeProfile}
                    onChange={(checked) => setPrivacy({ ...privacy, includeProfile: checked })}
                  />
                  <Switch
                    id="alert-on-access"
                    label={t("settings.alertOnAccess")}
                    description={t("settings.alertOnAccessBody")}
                    checked={privacy.alertOnAccess}
                    onChange={(checked) => setPrivacy({ ...privacy, alertOnAccess: checked })}
                  />
                </div>
                <div className="border-t border-slate-100 p-5 sm:p-6">
                  <Select
                    label={t("settings.defaultDuration")}
                    value={privacy.defaultDuration}
                    onChange={(event) =>
                      setPrivacy({ ...privacy, defaultDuration: event.target.value })
                    }
                    options={[
                      { value: "1h", label: t("share.duration1h") },
                      { value: "24h", label: t("share.duration24h") },
                      { value: "7d", label: t("share.duration7d") },
                      { value: "30d", label: t("share.duration30d") },
                    ]}
                    hint={t("settings.defaultDurationHint")}
                  />
                </div>
                <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/50 px-5 py-4 sm:flex-row sm:justify-between sm:px-6">
                  <p className="text-[11.5px] text-slate-400">{t("settings.savedTabOnly")}</p>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setPrivacy(DEFAULT_PRIVACY)}>
                      <RotateCcw className="h-4 w-4" /> {t("common.reset")}
                    </Button>
                    <Button onClick={() => save(t("settings.privacy"))}>
                      <Save className="h-4 w-4" /> {t("settings.savePreferences")}
                    </Button>
                  </div>
                </div>
              </Card>

              <Card>
                <CardHeader
                  title={t("settings.dataRecords")}
                  description={t("settings.dataRecordsBody")}
                />
                <div className="space-y-3 p-5 text-[12.5px] sm:p-6">
                  {[
                    {
                      icon: Lock,
                      title: t("settings.privateDefault"),
                      detail: t("settings.privateDefaultBody"),
                    },
                    {
                      icon: ShieldCheck,
                      title: t("settings.revocable"),
                      detail: t("settings.revocableBody"),
                    },
                    {
                      icon: CheckCircle2,
                      title: t("settings.noThirdParty"),
                      detail: t("settings.noThirdPartyBody"),
                    },
                  ].map((item) => (
                    <div key={item.title} className="flex gap-3 rounded-xl bg-slate-50/70 p-3.5">
                      <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-accent-600" />
                      <div>
                        <p className="font-medium text-brand-800">{item.title}</p>
                        <p className="mt-0.5 text-[11.5px] leading-relaxed text-slate-500">
                          {item.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

            </div>
          )}

          {tab === "notifications" && (
            <div className="space-y-5">
              <Card>
                <CardHeader
                  title={t("settings.channels")}
                  description={t("settings.channelsBody")}
                  icon={
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                      <Bell className="h-4 w-4" />
                    </span>
                  }
                />
                <div className="divide-y divide-slate-100 px-5 sm:px-6">
                  <Switch
                    id="notify-email"
                    label={t("settings.email")}
                    description={t("settings.emailBody")}
                    checked={notifications.email}
                    onChange={(checked) => setNotifications({ ...notifications, email: checked })}
                  />
                  <Switch
                    id="notify-sms"
                    label={t("settings.sms")}
                    description={t("settings.smsBody")}
                    checked={notifications.sms}
                    onChange={(checked) => setNotifications({ ...notifications, sms: checked })}
                  />
                  <Switch
                    id="notify-push"
                    label={t("settings.push")}
                    description={t("settings.pushBody")}
                    checked={notifications.push}
                    onChange={(checked) => setNotifications({ ...notifications, push: checked })}
                  />
                </div>
              </Card>

              <Card>
                <CardHeader title={t("settings.events")} description={t("settings.eventsBody")} />
                <div className="divide-y divide-slate-100 px-5 sm:px-6">
                  <Switch
                    id="notify-shares"
                    label={t("settings.shareActivity")}
                    description={t("settings.shareActivityBody")}
                    checked={notifications.shareAlerts}
                    onChange={(checked) =>
                      setNotifications({ ...notifications, shareAlerts: checked })
                    }
                  />
                  <Switch
                    id="notify-digest"
                    label={t("settings.weeklyDigest")}
                    description={t("settings.weeklyDigestBody")}
                    checked={notifications.weeklyDigest}
                    onChange={(checked) =>
                      setNotifications({ ...notifications, weeklyDigest: checked })
                    }
                  />
                </div>
                <div className="border-t border-slate-100 p-5 sm:p-6">
                  <Select
                    label={t("settings.digestDay")}
                    value={notifications.digestTime}
                    onChange={(event) =>
                      setNotifications({ ...notifications, digestTime: event.target.value })
                    }
                    options={[
                      { value: "monday", label: t("settings.monday") },
                      { value: "friday", label: t("settings.friday") },
                      { value: "sunday", label: t("settings.sunday") },
                    ]}
                    disabled={!notifications.weeklyDigest}
                  />
                  <div className="mt-4 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-[11.5px] leading-relaxed text-slate-500">
                    <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    {t("settings.deliveryNote")}
                  </div>
                </div>
                <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/50 px-5 py-4 sm:flex-row sm:justify-between sm:px-6">
                  <p className="text-[11.5px] text-slate-400">{t("settings.noMessages")}</p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => setNotifications(DEFAULT_NOTIFICATIONS)}
                    >
                      <RotateCcw className="h-4 w-4" /> {t("common.reset")}
                    </Button>
                    <Button onClick={() => save(t("settings.notification"))}>
                      <Save className="h-4 w-4" /> {t("settings.savePreferences")}
                    </Button>
                  </div>
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
