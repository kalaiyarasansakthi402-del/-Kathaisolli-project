import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { createApiClient, KathaisolliApiClient } from '@kathaisolli/api-client';
import type { User, AuthSessionResponse } from '@kathaisolli/shared-types';
import { authClient } from '../lib/neon-auth';

export interface RegisterParams {
  username: string;
  password: string;
  phoneNumber?: string;
  acceptedAgreements?: boolean;
  agreementVersion?: string;
  email?: string;
  displayName?: string;
  autoLogin?: boolean;
}

export interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (identifier: string, pass: string, rememberMe?: boolean) => Promise<AuthSessionResponse>;
  register: (params: RegisterParams) => Promise<AuthSessionResponse>;
  loginWithNeon?: (params: { email: string; password: string; rememberMe?: boolean }) => Promise<AuthSessionResponse>;
  registerWithNeon?: (params: { email: string; password: string; name?: string }) => Promise<AuthSessionResponse>;
  logout: () => Promise<void>;
  updateProfile: (data: { displayName?: string; avatarUrl?: string }) => Promise<User>;
  refreshProfile: () => Promise<void>;
  forgotPassword: (
    payload:
      | string
      | {
          email: string;
          username?: string;
          newPassword?: string;
          reason?: string;
          agreedToTerms?: boolean;
        },
  ) => Promise<{ success: boolean; message: string; resetToken?: string }>;
  resetPassword: (token: string, newPassword: string) => Promise<{ success: boolean; message: string }>;
  api: KathaisolliApiClient;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'kathaisolli_token';
const USER_KEY = 'kathaisolli_user';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null;
  });

  const [user, setUser] = useState<User | null>(() => {
    try {
      const cached = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initialize unified API client
  const api = useMemo(() => {
    const rawEnv = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
    let baseURL: string;
    if (rawEnv) {
      const stripped = rawEnv.replace(/\/+$/, '');
      if (stripped.endsWith('/api/v1')) {
        baseURL = stripped;
      } else if (stripped.endsWith('/api')) {
        baseURL = `${stripped}/v1`;
      } else {
        baseURL = `${stripped}/api/v1`;
      }
    } else {
      baseURL = import.meta.env.PROD
        ? '/api/v1'
        : 'http://localhost:3000/api/v1';
    }

    return createApiClient({
      baseURL,
      getToken: () => token,
      onUnauthorized: () => {
        setToken(null);
        setUser(null);
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        sessionStorage.removeItem(TOKEN_KEY);
        sessionStorage.removeItem(USER_KEY);
      },
    });
  }, [token]);

  // Load and verify existing session on initial mount
  useEffect(() => {
    let isMounted = true;

    async function verifySession() {
      if (!token) {
        if (isMounted) setIsLoading(false);
        return;
      }

      try {
        const profile = await api.auth.getProfile();
        if (isMounted) {
          setUser(profile);
          if (localStorage.getItem(TOKEN_KEY)) {
            localStorage.setItem(USER_KEY, JSON.stringify(profile));
          } else {
            sessionStorage.setItem(USER_KEY, JSON.stringify(profile));
          }
        }
      } catch (err) {
        console.warn('[AuthContext] Session verification failed, clearing stale auth:', err);
        if (isMounted) {
          setToken(null);
          setUser(null);
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
          sessionStorage.removeItem(TOKEN_KEY);
          sessionStorage.removeItem(USER_KEY);
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    verifySession();

    return () => {
      isMounted = false;
    };
  }, [token, api]);

  // User Login Handler
  const login = useCallback(
    async (identifier: string, pass: string, rememberMe = true): Promise<AuthSessionResponse> => {
      const trimmed = identifier.trim();
      const payload = trimmed.includes('@')
        ? { email: trimmed.toLowerCase(), password: pass }
        : { username: trimmed.toLowerCase(), password: pass };
      const res = await api.auth.login(payload);

      if (res.accessToken && res.user) {
        setToken(res.accessToken);
        setUser(res.user);

        if (rememberMe) {
          localStorage.setItem(TOKEN_KEY, res.accessToken);
          localStorage.setItem(USER_KEY, JSON.stringify(res.user));
          sessionStorage.removeItem(TOKEN_KEY);
          sessionStorage.removeItem(USER_KEY);
        } else {
          sessionStorage.setItem(TOKEN_KEY, res.accessToken);
          sessionStorage.setItem(USER_KEY, JSON.stringify(res.user));
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
        }
      }

      return res;
    },
    [api],
  );

  // User Registration Handler
  const register = useCallback(
    async (params: RegisterParams): Promise<AuthSessionResponse> => {
      const trimmedUsername = (params.username || params.email?.split('@')[0] || '').trim().toLowerCase();
      const res = await api.auth.register({
        username: trimmedUsername,
        password: params.password,
        phoneNumber: params.phoneNumber ? params.phoneNumber.trim() : undefined,
        email: params.email ? params.email.trim().toLowerCase() : undefined,
        displayName: params.displayName ? params.displayName.trim() : params.username,
      });

      if (params.autoLogin && res.accessToken && res.user) {
        setToken(res.accessToken);
        setUser(res.user);
        localStorage.setItem(TOKEN_KEY, res.accessToken);
        localStorage.setItem(USER_KEY, JSON.stringify(res.user));
      }

      return res;
    },
    [api],
  );

  // User Logout Handler
  const logout = useCallback(async () => {
    try {
      if (token) {
        await api.auth.logout();
      }
    } catch (err) {
      console.warn('[AuthContext] Remote logout failed:', err);
    } finally {
      authClient.signOut().catch(() => {});
      setToken(null);
      setUser(null);
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);
    }
  }, [api, token]);

  // Neon Managed Auth - Login
  const loginWithNeon = useCallback(
    async (params: { email: string; password: string; rememberMe?: boolean }): Promise<AuthSessionResponse> => {
      const normalizedEmail = params.email.trim().toLowerCase();
      const neonRes = await authClient.signIn.email({
        email: normalizedEmail,
        password: params.password,
        rememberMe: params.rememberMe ?? true,
      });

      if (neonRes.error) {
        throw new Error(neonRes.error.message || 'Neon authentication failed.');
      }

      const sessionToken = neonRes.data?.session?.token || authClient.getToken() || '';
      const session = await api.auth.neonSync({
        email: normalizedEmail,
        sessionToken,
        name: neonRes.data?.user?.name,
        neonUserId: neonRes.data?.user?.id,
        emailVerified: Boolean(neonRes.data?.user?.emailVerified),
      });

      if (session.accessToken && session.user) {
        setToken(session.accessToken);
        setUser(session.user);
        if (params.rememberMe ?? true) {
          localStorage.setItem(TOKEN_KEY, session.accessToken);
          localStorage.setItem(USER_KEY, JSON.stringify(session.user));
          sessionStorage.removeItem(TOKEN_KEY);
          sessionStorage.removeItem(USER_KEY);
        } else {
          sessionStorage.setItem(TOKEN_KEY, session.accessToken);
          sessionStorage.setItem(USER_KEY, JSON.stringify(session.user));
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
        }
      }

      return session;
    },
    [api],
  );

  // Neon Managed Auth - Register
  const registerWithNeon = useCallback(
    async (params: { email: string; password: string; name?: string }): Promise<AuthSessionResponse> => {
      const normalizedEmail = params.email.trim().toLowerCase();
      const displayName = params.name?.trim() || normalizedEmail.split('@')[0];

      const neonRes = await authClient.signUp.email({
        email: normalizedEmail,
        password: params.password,
        name: displayName,
      });

      if (neonRes.error) {
        throw new Error(neonRes.error.message || 'Neon registration failed.');
      }

      const sessionToken = neonRes.data?.session?.token || authClient.getToken() || '';
      const session = await api.auth.neonSync({
        email: normalizedEmail,
        sessionToken,
        name: displayName,
        neonUserId: neonRes.data?.user?.id,
        emailVerified: Boolean(neonRes.data?.user?.emailVerified),
      });

      if (session.accessToken && session.user) {
        setToken(session.accessToken);
        setUser(session.user);
        localStorage.setItem(TOKEN_KEY, session.accessToken);
        localStorage.setItem(USER_KEY, JSON.stringify(session.user));
      }

      return session;
    },
    [api],
  );

  // Refresh Profile
  const refreshProfile = useCallback(async () => {
    if (!token) return;
    try {
      const profile = await api.auth.getProfile();
      setUser(profile);
      if (localStorage.getItem(TOKEN_KEY)) {
        localStorage.setItem(USER_KEY, JSON.stringify(profile));
      } else {
        sessionStorage.setItem(USER_KEY, JSON.stringify(profile));
      }
    } catch {
      // Ignored
    }
  }, [token, api]);

  // Update Profile
  const updateProfile = useCallback(
    async (data: { displayName?: string; avatarUrl?: string }) => {
      const updated = await api.auth.updateProfile(data);
      setUser(updated);
      if (localStorage.getItem(TOKEN_KEY)) {
        localStorage.setItem(USER_KEY, JSON.stringify(updated));
      } else {
        sessionStorage.setItem(USER_KEY, JSON.stringify(updated));
      }
      return updated;
    },
    [api],
  );

  // Forgot Password
  const forgotPassword = useCallback(
    async (
      payload:
        | string
        | {
            email: string;
            username?: string;
            newPassword?: string;
            reason?: string;
            agreedToTerms?: boolean;
          },
    ) => {
      if (typeof payload === 'string') {
        return api.auth.forgotPassword(payload.trim().toLowerCase());
      }
      return api.auth.forgotPassword({
        ...payload,
        email: payload.email.trim().toLowerCase(),
        username: payload.username?.trim(),
        reason: payload.reason?.trim(),
      });
    },
    [api],
  );

  // Reset Password
  const resetPassword = useCallback(
    async (tokenVal: string, newPassword: string) => {
      return api.auth.resetPassword({ token: tokenVal, newPassword });
    },
    [api],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        register,
        loginWithNeon,
        registerWithNeon,
        logout,
        updateProfile,
        refreshProfile,
        forgotPassword,
        resetPassword,
        api,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

export default AuthContext;
