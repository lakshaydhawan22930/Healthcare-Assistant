import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { ApiClient } from "@meditrack/api-client";
import type { AuthUser, LoginInput, RegisterInput } from "@meditrack/shared";
import { API_URL } from "./config";
import { tokenStore } from "./tokenStore";

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  api: ApiClient;
  login: (input: LoginInput) => Promise<AuthUser>;
  register: (input: RegisterInput) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const api = useMemo(
    () =>
      new ApiClient({
        baseUrl: API_URL,
        tokens: tokenStore,
        onAuthLost: () => setUser(null),
      }),
    []
  );

  useEffect(() => {
    let cancelled = false;
    // Don't let a slow / unreachable API keep the app on the splash spinner.
    const withTimeout = <T,>(p: Promise<T>, ms: number) =>
      Promise.race([
        p,
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("api-timeout")), ms)
        ),
      ]);

    (async () => {
      try {
        const { user } = await withTimeout(api.me(), 6000);
        if (!cancelled && user) {
          setUser({ id: user.id, role: user.role, name: user.name, email: user.email });
        }
      } catch {
        // not logged in, or API unreachable → fall through to the login screen
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [api]);

  const value: AuthState = {
    user,
    loading,
    api,
    login: async (input) => {
      const { user } = await api.login(input);
      setUser(user);
      return user;
    },
    register: async (input) => {
      const { user } = await api.register(input);
      setUser(user);
      return user;
    },
    logout: async () => {
      await api.logout();
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
