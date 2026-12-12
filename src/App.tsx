import { useEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { AppDataProvider } from "./context/DataContext";
import { I18nProvider } from "./i18n";
import { ToastProvider } from "./components/ui/Toast";
import { PatientLayout } from "./components/layout/PatientLayout";
import { LandingPage } from "./pages/marketing/LandingPage";
import { LoginPage } from "./pages/auth/LoginPage";
import { SignupPage } from "./pages/auth/SignupPage";
import { OnboardingPage } from "./pages/auth/OnboardingPage";
import { ForgotPasswordPage } from "./pages/auth/ForgotPasswordPage";
import { OverviewPage } from "./pages/patient/OverviewPage";
import { RecordsPage } from "./pages/patient/RecordsPage";
import { SectionsPage } from "./pages/patient/SectionsPage";
import { UploadPage } from "./pages/patient/UploadPage";
import { HistoryPage } from "./pages/patient/HistoryPage";
import { AccessPage } from "./pages/patient/AccessPage";
import { FamilyPage } from "./pages/patient/FamilyPage";
import { FamilyMemberPage } from "./pages/patient/FamilyMemberPage";
import { ActivityPage } from "./pages/patient/ActivityPage";
import { ProfilePage } from "./pages/patient/ProfilePage";
import { SettingsPage } from "./pages/patient/SettingsPage";
import { DoctorAccessPage } from "./pages/doctor/DoctorAccessPage";
import { EmergencyCardPage } from "./pages/public/EmergencyCardPage";
import { NotFoundPage } from "./pages/NotFoundPage";

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);

  return null;
}

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-700" />
    </div>
  );
}

function RequireUser() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return <Outlet />;
}

function RequireProfile() {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (!profile) return <Navigate to="/onboarding" replace />;
  return <Outlet />;
}

export default function App() {
  return (
    <I18nProvider>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <AppDataProvider>
              <ScrollToTop />
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/doctor/access" element={<DoctorAccessPage />} />
                <Route path="/doctor/access/:token" element={<DoctorAccessPage />} />
                <Route path="/emergency/:token" element={<EmergencyCardPage />} />
                <Route path="/doctor" element={<Navigate to="/doctor/access" replace />} />

                <Route element={<RequireUser />}>
                  <Route path="/onboarding" element={<OnboardingPage />} />
                </Route>

                <Route element={<RequireProfile />}>
                  <Route path="/app" element={<PatientLayout />}>
                    <Route index element={<OverviewPage />} />
                    <Route path="records" element={<RecordsPage />} />
                    <Route path="sections" element={<SectionsPage />} />
                    <Route path="upload" element={<UploadPage />} />
                    <Route path="history" element={<HistoryPage />} />
                    <Route path="share/access" element={<AccessPage />} />
                    <Route path="family" element={<FamilyPage />} />
                    <Route path="family/:ownerId" element={<FamilyMemberPage />} />
                    <Route path="activity" element={<ActivityPage />} />
                    <Route path="profile" element={<ProfilePage />} />
                    <Route path="settings" element={<SettingsPage />} />
                  </Route>
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </AppDataProvider>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </I18nProvider>
  );
}
