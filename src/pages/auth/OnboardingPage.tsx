import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, IdCard, Loader2, Phone, UserRound } from "lucide-react";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { useAuth } from "../../context/AuthContext";
import { useI18n } from "../../i18n";

export function OnboardingPage() {
  const { t } = useI18n();
  const { profile, saveProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [abhaNumber, setAbhaNumber] = useState("");
  const [errors, setErrors] = useState<{
    fullName?: string;
    phone?: string;
    abhaNumber?: string;
    form?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);

  if (profile) return <Navigate to="/app" replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: typeof errors = {};
    if (fullName.trim().length < 3) nextErrors.fullName = t("auth.signupErrorName");
    if (phone.replace(/\D/g, "").length < 8) nextErrors.phone = t("auth.signupErrorPhone");
    if (abhaNumber.trim() && abhaNumber.replace(/\D/g, "").length !== 14)
      nextErrors.abhaNumber = t("onboarding.abhaError");

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    const result = await saveProfile({ fullName, phone, abhaNumber });
    setSubmitting(false);

    if (result === "abha_taken") {
      setErrors({ abhaNumber: t("onboarding.abhaTaken") });
      return;
    }
    if (result) {
      setErrors({ form: t("auth.errorGeneric") });
      return;
    }

    navigate("/app", { replace: true });
  };

  return (
    <AuthLayout
      heading={t("onboarding.heading")}
      subheading={t("onboarding.subheading")}
      topRight={
        <button
          type="button"
          onClick={() => void signOut()}
          className="text-[12.5px] font-medium text-slate-500 hover:text-brand-800"
        >
          {t("auth.signOut")}
        </button>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <Input
          label={t("onboarding.fullName")}
          placeholder={t("auth.fullNamePlaceholder")}
          autoComplete="name"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          error={errors.fullName}
          leadingIcon={<UserRound className="h-4 w-4" />}
        />
        <Input
          label={t("onboarding.phone")}
          type="tel"
          placeholder={t("auth.phonePlaceholder")}
          autoComplete="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          error={errors.phone}
          leadingIcon={<Phone className="h-4 w-4" />}
        />
        <Input
          label={t("onboarding.abha")}
          placeholder={t("onboarding.abhaPlaceholder")}
          hint={t("onboarding.abhaHint")}
          value={abhaNumber}
          onChange={(event) => setAbhaNumber(event.target.value)}
          error={errors.abhaNumber}
          leadingIcon={<IdCard className="h-4 w-4" />}
        />

        {errors.form && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] font-medium text-rose-700">
            {errors.form}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> {t("onboarding.saving")}
            </>
          ) : (
            <>
              {t("onboarding.continue")} <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}
