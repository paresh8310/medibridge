import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import { fetchProfile, isDuplicateError, upsertProfile, type ProfileRow } from "../lib/db";

export type AuthErrorCode =
  | "invalid_credentials"
  | "email_taken"
  | "weak_password"
  | "email_not_confirmed"
  | "confirm_email"
  | "abha_taken"
  | "unknown";

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: ProfileRow | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<AuthErrorCode | null>;
  signUp: (email: string, password: string) => Promise<AuthErrorCode | null>;
  signOut: () => Promise<void>;
  saveProfile: (input: {
    fullName: string;
    phone: string;
    abhaNumber: string;
  }) => Promise<AuthErrorCode | null>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapAuthError(message: string): AuthErrorCode {
  const text = message.toLowerCase();
  if (text.includes("already registered") || text.includes("already exists")) return "email_taken";
  if (text.includes("invalid login")) return "invalid_credentials";
  if (text.includes("email not confirmed")) return "email_not_confirmed";
  if (text.includes("password")) return "weak_password";
  return "unknown";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (userId: string | undefined) => {
    if (!userId) {
      setProfile(null);
      return;
    }
    try {
      setProfile(await fetchProfile(userId));
    } catch {
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    let active = true;

    void supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      setSession(data.session);
      await loadProfile(data.session?.user.id);
      if (active) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      void loadProfile(next?.user.id);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return mapAuthError(error.message);
    return null;
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return mapAuthError(error.message);
    if (data.user && !data.session) return "confirm_email";
    return null;
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
  }, []);

  const saveProfile = useCallback(
    async (input: { fullName: string; phone: string; abhaNumber: string }) => {
      const userId = session?.user.id;
      if (!userId) return "unknown";
      try {
        const row = await upsertProfile({
          id: userId,
          full_name: input.fullName.trim(),
          phone: input.phone.trim(),
          abha_number: input.abhaNumber.trim() || null,
        });
        setProfile(row);
        return null;
      } catch (error) {
        if (isDuplicateError(error as { code?: string })) return "abha_taken";
        return "unknown";
      }
    },
    [session],
  );

  const refreshProfile = useCallback(async () => {
    await loadProfile(session?.user.id);
  }, [loadProfile, session]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading,
      signIn,
      signUp,
      signOut,
      saveProfile,
      refreshProfile,
    }),
    [session, profile, loading, signIn, signUp, signOut, saveProfile, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
