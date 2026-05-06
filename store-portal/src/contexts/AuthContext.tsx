import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AuthApi } from '@/api/generated/apis/AuthApi';
import { Configuration } from '@/api/generated/runtime';
import { getApiBaseUrl } from '@/lib/api-env';
import { readJson } from '@/lib/api-json';
import { createOpenApiConfiguration } from '@/lib/openapi-configuration';
import {
  getAccessToken,
  getStoredUserEmail,
  setAccessToken,
  setStoredUserEmail,
} from '@/lib/tokens';
import type { StoreDetail, StoreListItem } from '@/lib/domain-types';
import { getDeviceId } from '@/lib/device-id';
import { getRolesFromPayload } from '@/lib/jwt-payload';
import { DEVICE_LABEL_PORTAL_WEB } from '@/lib/brand';
import { isPortalAllowedRoles } from '@/lib/portal-roles';
import {
  useStoreDetailQuery,
  useStoresListQuery,
} from '@/queries/stores-queries';
import { qk } from '@/lib/query-keys';

const CURRENT_STORE_KEY = 'current_store_id';

interface User {
  email: string;
  roles: string[];
}

export type LoginResult =
  | { requiresDeviceVerification: true; verificationId: string }
  | { forbiddenPortalRole: true }
  | Record<string, never>;

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  accessToken: string | null;
  currentStore: StoreDetail | StoreListItem | null;
  stores: StoreListItem[];
  storesLoading: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  verifyDevice: (
    code: string,
    email: string,
    verificationId: string,
  ) => Promise<LoginResult>;
  applyPortalSession: (
    accessToken: string,
    email: string,
    roles: string[],
  ) => void;
  logout: () => Promise<void>;
  setCurrentStore: (store: StoreListItem | StoreDetail) => void;
  refreshStores: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readCurrentStoreId(): string | null {
  try {
    return localStorage.getItem(CURRENT_STORE_KEY);
  } catch {
    return null;
  }
}

function initialUserFromStorage(): User | null {
  const token = getAccessToken();
  if (!token) return null;
  const roles = getRolesFromPayload(token);
  if (!roles || !isPortalAllowedRoles(roles)) return null;
  const email = getStoredUserEmail();
  return { email: email ?? '', roles };
}

function initialTokenFromStorage(): string | null {
  const token = getAccessToken();
  if (!token) return null;
  const roles = getRolesFromPayload(token);
  if (!roles || !isPortalAllowedRoles(roles)) return null;
  return token;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [accessToken, setTokenState] = useState<string | null>(
    initialTokenFromStorage,
  );
  const [user, setUser] = useState<User | null>(initialUserFromStorage);
  const [hydrated, setHydrated] = useState(false);
  const [currentStoreId, setCurrentStoreId] = useState<string | null>(() =>
    readCurrentStoreId(),
  );

  const storesQuery = useStoresListQuery(!!accessToken);
  const storeDetailQuery = useStoreDetailQuery(
    currentStoreId,
    !!accessToken && !!currentStoreId,
  );

  useEffect(() => {
    setHydrated(true);
  }, []);

  /** Remove sessão inválida para o portal (ex.: só cliente). */
  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;
    const roles = getRolesFromPayload(token);
    if (!roles || !isPortalAllowedRoles(roles)) {
      setAccessToken(null);
      setTokenState(null);
      setStoredUserEmail(null);
      setUser(null);
      setCurrentStoreId(null);
      try {
        localStorage.removeItem(CURRENT_STORE_KEY);
      } catch {
        /* ignore */
      }
      queryClient.removeQueries();
    }
  }, [queryClient]);

  const stores = storesQuery.data ?? [];

  useEffect(() => {
    if (storesQuery.data === undefined) return;
    if (storesQuery.data.length === 0) {
      if (currentStoreId !== null) {
        setCurrentStoreId(null);
        try {
          localStorage.removeItem(CURRENT_STORE_KEY);
        } catch {
          /* ignore */
        }
      }
      return;
    }
    const ids = new Set(storesQuery.data.map((s) => s.id));
    if (!currentStoreId || !ids.has(currentStoreId)) {
      const next = storesQuery.data[0].id;
      setCurrentStoreId(next);
      try {
        localStorage.setItem(CURRENT_STORE_KEY, next);
      } catch {
        /* ignore */
      }
    }
  }, [storesQuery.data, currentStoreId]);

  const currentStore = useMemo(() => {
    if (!currentStoreId) return null;
    const detail = storeDetailQuery.data;
    if (detail && detail.id === currentStoreId) return detail;
    return stores.find((s) => s.id === currentStoreId) ?? null;
  }, [currentStoreId, storeDetailQuery.data, stores]);

  const isLoading =
    !hydrated || (!!accessToken && storesQuery.isLoading && !storesQuery.data);

  const handleSetCurrentStore = useCallback((store: StoreListItem | StoreDetail) => {
    setCurrentStoreId(store.id);
    try {
      localStorage.setItem(CURRENT_STORE_KEY, store.id);
    } catch {
      /* ignore */
    }
  }, []);

  const refreshStores = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: qk.stores });
    if (currentStoreId) {
      await queryClient.invalidateQueries({ queryKey: qk.store(currentStoreId) });
    }
  }, [queryClient, currentStoreId]);

  const applyPortalSession = useCallback(
    (newToken: string, email: string, roles: string[]) => {
      if (!isPortalAllowedRoles(roles)) return;
      setAccessToken(newToken);
      setTokenState(newToken);
      setStoredUserEmail(email);
      setUser({ email, roles });
      void queryClient.invalidateQueries({ queryKey: qk.stores });
    },
    [queryClient],
  );

  const login = useCallback(
    async (email: string, password: string): Promise<LoginResult> => {
      const authApi = new AuthApi(
        new Configuration({ basePath: getApiBaseUrl() }),
      );
      const raw = await authApi.authControllerLoginRaw({
        loginDto: {
          email,
          password,
          deviceId: getDeviceId(),
          deviceLabel: DEVICE_LABEL_PORTAL_WEB,
        },
      });
      const data = (await readJson(raw.raw)) as {
        accessToken?: string;
        requiresDeviceVerification?: boolean;
        verificationId?: string;
        user?: { email?: string; roles?: string[]; role?: string };
      };

      if (data.requiresDeviceVerification && data.verificationId) {
        return {
          requiresDeviceVerification: true,
          verificationId: data.verificationId,
        };
      }

      if (data.accessToken) {
        const rolesFromUser = data.user?.roles;
        const legacyRole = data.user?.role;
        const roles =
          rolesFromUser?.length
            ? rolesFromUser
            : legacyRole
              ? [legacyRole]
              : getRolesFromPayload(data.accessToken);
        if (!roles || !isPortalAllowedRoles(roles)) {
          return { forbiddenPortalRole: true };
        }
        setAccessToken(data.accessToken);
        setTokenState(data.accessToken);
        const em = data.user?.email ?? email;
        setStoredUserEmail(em);
        setUser({ email: em, roles });
        await queryClient.invalidateQueries({ queryKey: qk.stores });
        return {};
      }

      throw new Error('Resposta de login inválida');
    },
    [queryClient],
  );

  const verifyDevice = useCallback(
    async (
      code: string,
      email: string,
      verificationId: string,
    ): Promise<LoginResult> => {
      const authApi = new AuthApi(
        new Configuration({ basePath: getApiBaseUrl() }),
      );
      const raw = await authApi.authControllerVerifyDeviceRaw({
        verifyLoginDeviceDto: {
          email,
          code,
          verificationId,
          deviceId: getDeviceId(),
          deviceLabel: DEVICE_LABEL_PORTAL_WEB,
        },
      });
      const data = (await readJson(raw.raw)) as {
        accessToken?: string;
        user?: { email?: string; roles?: string[]; role?: string };
      };
      if (!data.accessToken) throw new Error('Token não retornado');
      const rolesFromUser = data.user?.roles;
      const legacyRole = data.user?.role;
      const roles =
        rolesFromUser?.length
          ? rolesFromUser
          : legacyRole
            ? [legacyRole]
            : getRolesFromPayload(data.accessToken);
      if (!roles || !isPortalAllowedRoles(roles)) {
        return { forbiddenPortalRole: true };
      }
      setAccessToken(data.accessToken);
      setTokenState(data.accessToken);
      const em = data.user?.email ?? email;
      setStoredUserEmail(em);
      setUser({ email: em, roles });
      await queryClient.invalidateQueries({ queryKey: qk.stores });
      return {};
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    const token = getAccessToken();
    try {
      if (token) {
        const authApi = new AuthApi(
          createOpenApiConfiguration(() => token),
        );
        await authApi.authControllerLogout({
          logoutDto: { deviceId: getDeviceId() },
        });
      }
    } catch {
      /* ignore */
    }
    setAccessToken(null);
    setTokenState(null);
    setStoredUserEmail(null);
    setUser(null);
    setCurrentStoreId(null);
    try {
      localStorage.removeItem(CURRENT_STORE_KEY);
    } catch {
      /* ignore */
    }
    queryClient.removeQueries();
  }, [queryClient]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user && !!accessToken,
        isLoading,
        accessToken,
        currentStore,
        stores,
        storesLoading: storesQuery.isFetching,
        login,
        verifyDevice,
        applyPortalSession,
        logout,
        setCurrentStore: handleSetCurrentStore,
        refreshStores,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
