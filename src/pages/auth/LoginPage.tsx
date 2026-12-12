import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Loader2, Lock, Mail, Stethoscope } from "lucide-react";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { useToast } from "../../components/ui/Toast";
import { useAuth, type AuthErrorCode } from "../../context/AuthContext";
import { useI18n } from "../../i18n";

export function LoginPage() {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const { signIn } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/app";

  const messageFor = (code: AuthErrorCode) => {
    switch (code) {
      case "invalid_credentials":
        return t("auth.errorInvalid");
      case "email_not_confirmed":
        return t("auth.errorNotConfirmed");
      default:
        return t("auth.errorGeneric");
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: typeof errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = t("auth.loginErrorEmail");
    }
    if (password.length < 6) {
      nextErrors.password = t("auth.loginErrorPassword");
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    const result = await signIn(email.trim(), password);
    setSubmitting(false);

    if (result) {
      setErrors({ form: messageFor(result) });
      return;
    }

    toast({
      title: t("auth.loginSuccessTitle"),
      description: t("auth.loginSuccessBody"),
      tone: "success",
    });
    navigate(from, { replace: true });
  };

  return (
    <AuthLayout
      variant="patient"
      heading={t("auth.loginHeading")}
      subheading={t("auth.loginSubheading")}
      topRight={
        <Link
          to="/doctor/access"
          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-slate-500 hover:text-brand-800"
        >
          <Stethoscope className="h-3.5 w-3.5" /> {t("marketing.doctorPortal")}
        </Link>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input
          label={t("auth.email")}
          type="email"
          autoComplete="email"
          placeholder={t("auth.emailPlaceholder")}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
          leadingIcon={<Mail className="h-4 w-4" />}
        />
        <Input
          label={t("auth.password")}
          type="password"
          autoComplete="current-password"
          placeholder={t("auth.passwordPlaceholder")}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
          leadingIcon={<Lock className="h-4 w-4" />}
        />

        {errors.form && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] font-medium text-rose-700">
            {errors.form}
          </p>
        )}

        <div className="flex items-center justify-end">
          <Link
            to="/forgot-password"
            className="text-[12.5px] font-semibold text-brand-600 hover:text-brand-800"
          >
            {t("auth.forgot")}
          </Link>
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> {t("auth.signingIn")}
            </>
          ) : (
            <>
              {t("auth.login")} <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      <p className="mt-7 text-center text-[13px] text-slate-500">
        {t("auth.newHere")}{" "}
        <Link to="/signup" className="font-semibold text-brand-700 hover:text-brand-900">
          {t("auth.createAccount")}
        </Link>
      </p>
    </AuthLayout>
  );
}
