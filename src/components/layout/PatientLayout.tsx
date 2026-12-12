import { useEffect, useState, type FormEvent } from "react";
import {
  Activity,
  Bell,
  ChevronRight,
  Columns3,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  UploadCloud,
  UserRound,
  Users,
  X,
} from "lucide-react";
import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { Logo } from "../Logo";
import { Avatar } from "../ui/Avatar";
import { LanguageSwitcher } from "../i18n/LanguageSwitcher";
import { useI18n, type TranslationKey } from "../../i18n";
import { cn } from "../../lib/utils";
import { useAuth } from "../../context/AuthContext";
import { useAppData } from "../../context/DataContext";

const NAV_ITEMS: Array<{
  to: string;
  labelKey: TranslationKey;
  icon: typeof LayoutDashboard;
  end?: boolean;
}> = [
  { to: "/app", labelKey: "nav.overview", icon: LayoutDashboard, end: true },
  { to: "/app/records", labelKey: "nav.records", icon: FileText },
  { to: "/app/sections", labelKey: "nav.sections", icon: Columns3 },
  { to: "/app/upload", labelKey: "nav.upload", icon: UploadCloud },
  { to: "/app/history", labelKey: "nav.history", icon: History },
  { to: "/app/share/access", labelKey: "nav.share", icon: Share2 },
  { to: "/app/family", labelKey: "nav.family", icon: Users },
  { to: "/app/activity", labelKey: "nav.activity", icon: Activity },
  { to: "/app/profile", labelKey: "nav.profile", icon: UserRound },
  { to: "/app/settings", labelKey: "nav.settings", icon: Settings },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useI18n();
  const { profile } = useAppData();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pt-6">
        <Logo to="/app" />
      </div>

      <div className="mt-6 px-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-accent-600" aria-hidden />
            {t("nav.patientWorkspace")}
          </div>
          <p className="mt-1.5 truncate text-[13px] font-semibold text-brand-800">
            {profile.patientId}
          </p>
        </div>
      </div>

      <nav className="mt-5 flex-1 overflow-y-auto px-3 pb-4" aria-label={t("nav.main")}>
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      "group flex min-h-11 items-center gap-3 rounded-xl px-3 py-3 text-[13.5px] font-medium transition-all duration-200",
                      isActive
                        ? "bg-gradient-to-r from-brand-800 to-brand-700 text-white shadow-[0_10px_20px_-16px_rgba(14,74,50,0.95)]"
                        : "text-slate-600 hover:translate-x-0.5 hover:bg-brand-50 hover:text-brand-800",
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={cn(
                          "h-[18px] w-[18px] shrink-0",
                          isActive ? "text-accent-300" : "text-slate-400 group-hover:text-brand-500",
                        )}
                        aria-hidden
                      />
                      <span className="truncate">{t(item.labelKey)}</span>
                      {isActive && <ChevronRight className="ml-auto h-3.5 w-3.5 text-white/50" />}
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>

      </nav>

      <div className="border-t border-slate-100 p-3">
        <div className="mb-2">
          <LanguageSwitcher className="w-full" />
        </div>
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <Avatar name={profile.name} size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-brand-800">{profile.name}</p>
            <p className="truncate text-[11px] text-slate-400">{user?.email ?? profile.email}</p>
          </div>
          <button
            type="button"
            aria-label={t("common.signOut")}
            title={t("common.signOut")}
            onClick={() => {
              void signOut();
              navigate("/");
            }}
            className="rounded-lg p-2.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function PatientLayout() {
  const { t } = useI18n();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const { profile } = useAppData();

  useEffect(() => {
    setSidebarOpen(false);
    setNotificationsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sidebarOpen]);

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/app/records?search=${encodeURIComponent(trimmed)}` : "/app/records");
  };

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] border-r border-slate-200 bg-white lg:block">
        <SidebarContent />
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label={t("nav.closeNav")}
            className="animate-fade absolute inset-0 bg-brand-900/40 backdrop-blur-[2px]"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="animate-fade absolute inset-y-0 left-0 w-[86%] max-w-[300px] bg-white shadow-float">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-2.5 text-slate-400 hover:bg-slate-100"
              aria-label={t("nav.closeMenu")}
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setSidebarOpen(false)} />
          </div>
        </div>
      )}

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur-md">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2.5 text-slate-500 hover:bg-slate-100 lg:hidden"
              aria-label={t("nav.openNav")}
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="lg:hidden">
              <Logo to="/app" showTag={false} />
            </div>

            <form onSubmit={handleSearch} className="relative ml-1 hidden w-full max-w-sm md:block">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("nav.searchPlaceholder")}
                aria-label={t("nav.searchLabel")}
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-[13px] text-slate-700 placeholder:text-slate-400 focus:border-brand-300 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/10"
              />
            </form>

            <div className="ml-auto flex items-center gap-1.5">
              <div className="hidden lg:block">
                <LanguageSwitcher size="sm" />
              </div>
              <button
                type="button"
                onClick={() => navigate("/app/records")}
                aria-label={t("nav.searchRecords")}
                className="rounded-lg p-2.5 text-slate-500 hover:bg-slate-100 md:hidden"
              >
                <Search className="h-5 w-5" />
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotificationsOpen((open) => !open)}
                  aria-label={t("common.notifications")}
                  aria-expanded={notificationsOpen}
                  className="relative rounded-lg p-2.5 text-slate-500 transition-colors hover:bg-slate-100"
                >
                  <Bell className="h-5 w-5" />
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent-500 ring-2 ring-white" />
                </button>

                {notificationsOpen && (
                  <>
                    <button
                      type="button"
                      aria-label={t("common.close")}
                      className="fixed inset-0 z-30 cursor-default"
                      onClick={() => setNotificationsOpen(false)}
                    />
                    <div className="animate-rise absolute right-0 z-40 mt-2 w-[320px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-float">
                      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                        <p className="text-sm font-semibold text-brand-800">
                          {t("common.notifications")}
                        </p>
                      </div>
                      <div className="px-4 py-6 text-center">
                        <p className="text-[12.5px] font-medium text-slate-500">
                          {t("nav.noNotifications")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setNotificationsOpen(false);
                          navigate("/app/share/access");
                        }}
                        className="min-h-11 w-full border-t border-slate-100 bg-slate-50/60 px-4 py-2.5 text-[12px] font-semibold text-brand-700 hover:bg-brand-50"
                      >
                        {t("nav.manageAccess")}
                      </button>
                    </div>
                  </>
                )}
              </div>

              <NavLink
                to="/app/profile"
                className="ml-1 flex items-center gap-2 rounded-full p-0.5 pr-2 transition-colors hover:bg-slate-100"
                aria-label={t("nav.openProfile")}
              >
                <Avatar name={profile.name} size="sm" />
                <span className="hidden text-[12px] font-medium text-slate-600 sm:block">
                  {t("nav.patient")}
                </span>
              </NavLink>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1220px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {/* New key on each route change, so the page fades and rises in. */}
          <div key={location.pathname} className="animate-page">
            <Outlet />
          </div>
        </main>

        <footer className="border-t border-slate-200/70 px-4 py-5 sm:px-8">
          <p className="text-[11.5px] text-slate-400">{t("nav.footer")}</p>
        </footer>
      </div>
    </div>
  );
}
