import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Loader2, Lock, Mail } from "lucide-react";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { useToast } from "../../components/ui/Toast";
import { useAuth, type AuthErrorCode } from "../../context/AuthContext";
import { useI18n } from "../../i18n";

interface FormState {
  email: string;
  password: string;
  confirmPassword: string;
  terms: boolean;
}

const initialState: FormState = {
  email: "",
  password: "",
  confirmPassword: "",
  terms: false,
};

type Errors = Partial<Record<keyof FormState | "form", string>>;

function passwordScore(password: string) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

export function SignupPage() {
  const { t } = useI18n();
  const [form, setForm] = useState<FormState>(initialState);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const { signUp } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const score = passwordScore(form.password);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined, form: undefined }));
  };

  const messageFor = (code: AuthErrorCode) => {
    switch (code) {
      case "email_taken":
        return t("auth.errorEmailTaken");
      case "weak_password":
        return t("auth.signupErrorPassword");
      default:
        return t("auth.errorGeneric");
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: Errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      nextErrors.email = t("auth.loginErrorEmail");
    if (form.password.length < 8) nextErrors.password = t("auth.signupErrorPassword");
    if (form.confirmPassword !== form.password)
      nextErrors.confirmPassword = t("auth.signupErrorConfirm");
    if (!form.terms) nextErrors.terms = t("auth.signupErrorAgree");

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    const result = await signUp(form.email.trim(), form.password);
    setSubmitting(false);

    if (result === "confirm_email") {
      setErrors({ form: t("auth.errorConfirmEmail") });
      return;
    }
    if (result) {
      setErrors({ form: messageFor(result) });
      return;
    }

    toast({
      title: t("auth.signupSuccessTitle"),
      description: t("auth.signupSuccessBody"),
      tone: "success",
    });
    navigate("/onboarding", { replace: true });
  };

  return (
    <AuthLayout
      heading={t("auth.signupHeading")}
      subheading={t("auth.signupSubheading")}
      topRight={
        <span className="text-[12.5px] text-slate-500">
          {t("auth.alreadyRegistered")}{" "}
          <Link to="/login" className="font-semibold text-brand-700 hover:text-brand-900">
            {t("auth.signInLink")}
          </Link>
        </span>
      }
      maxWidth="max-w-[440px]"
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <Input
          label={t("auth.email")}
          type="email"
          placeholder={t("auth.emailPlaceholder")}
          autoComplete="email"
          value={form.email}
          onChange={(event) => update("email", event.target.value)}
          error={errors.email}
          leadingIcon={<Mail className="h-4 w-4" />}
        />

        <Input
          label={t("auth.password")}
          type="password"
          placeholder={t("auth.signupPasswordPlaceholder")}
          autoComplete="new-password"
          value={form.password}
          onChange={(event) => update("password", event.target.value)}
          error={errors.password}
          leadingIcon={<Lock className="h-4 w-4" />}
        />

        {form.password && (
          <div className="-mt-1">
            <div className="flex gap-1.5" aria-hidden>
              {[0, 1, 2, 3].map((index) => (
                <span
                  key={index}
                  className={`h-1 flex-1 rounded-full transition-colors ${
                    index < score
                      ? score <= 2
                        ? "bg-amber-400"
                        : "bg-emerald-500"
                      : "bg-slate-200"
                  }`}
                />
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400">
              {t("auth.passwordStrength")}:{" "}
              <span className="font-medium text-slate-600">
                {score <= 1
                  ? t("auth.strengthWeak")
                  : score === 2
                    ? t("auth.strengthFair")
                    : score === 3
                      ? t("auth.strengthGood")
                      : t("auth.strengthStrong")}
              </span>{" "}
              · {t("auth.strengthNote")}
            </p>
          </div>
        )}

        <Input
          label={t("auth.confirmPassword")}
          type="password"
          placeholder={t("auth.confirmPlaceholder")}
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={(event) => update("confirmPassword", event.target.value)}
          error={errors.confirmPassword}
          leadingIcon={<Lock className="h-4 w-4" />}
        />

        <div>
          <label className="flex cursor-pointer items-start gap-2.5 text-[12px] leading-relaxed text-slate-500">
            <input
              type="checkbox"
              checked={form.terms}
              onChange={(event) => update("terms", event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-brand-800"
            />
            <span>{t("auth.terms")}</span>
          </label>
          {errors.terms && (
            <p className="mt-1.5 text-[12px] font-medium text-rose-600">{errors.terms}</p>
          )}
        </div>

        {errors.form && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] font-medium text-rose-700">
            {errors.form}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> {t("auth.creating")}
            </>
          ) : (
            <>
              {t("auth.createAccountButton")} <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}
