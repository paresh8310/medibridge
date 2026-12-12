import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Loader2, Mail, MailCheck } from "lucide-react";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { Button, buttonStyles } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { useI18n } from "../../i18n";
import { supabase } from "../../lib/supabase";

export function ForgotPasswordPage() {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const address = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError(t("auth.loginErrorEmail"));
      return;
    }
    setError(undefined);
    setSubmitting(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(address, {
      redirectTo: `${window.location.origin}/login`,
    });
    setSubmitting(false);
    if (resetError) {
      setError(resetError.message);
      return;
    }
    setSent(true);
  };

  return (
    <AuthLayout
      heading={t("auth.forgotHeading")}
      subheading={t("auth.forgotSubheading")}
      topRight={
        <Link to="/login" className="text-[12.5px] font-semibold text-brand-700 hover:text-brand-900">
          {t("auth.forgotBackToLogin")}
        </Link>
      }
    >
      {sent ? (
        <div className="animate-rise rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
            <MailCheck className="h-5.5 w-5.5" />
          </div>
          <h2 className="mt-4 text-[17px] font-semibold text-brand-800">
            {t("auth.forgotEmailSent")}
          </h2>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-500">
            {t("auth.forgotEmailSentBody")}
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <Link to="/login" className={buttonStyles({ size: "md", className: "flex-1" })}>
              {t("auth.forgotBackToLogin")}
            </Link>
            <Button
              variant="outline"
              size="md"
              className="flex-1"
              onClick={() => {
                setSent(false);
                setEmail("");
              }}
            >
              {t("common.reset")}
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <Input
            label={t("auth.email")}
            type="email"
            autoComplete="email"
            placeholder={t("auth.emailPlaceholder")}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError(undefined);
            }}
            error={error}
            leadingIcon={<Mail className="h-4 w-4" />}
          />
          <Button type="submit" size="lg" className="mt-5 w-full" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> {t("auth.signingIn")}
              </>
            ) : (
              t("auth.sendResetLink")
            )}
          </Button>
          <Link
            to="/login"
            className="mt-5 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-slate-500 hover:text-brand-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {t("auth.forgotBackToLogin")}
          </Link>
        </form>
      )}
    </AuthLayout>
  );
}
