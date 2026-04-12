import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { authApi, setAccessToken, getAccessToken, storesApi, type Store } from "@/lib/api-client";

interface User {
  email: string;
}

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  currentStore: Store | null;
  stores: Store[];
  login: (email: string, password: string) => Promise<{ requiresDeviceVerification?: boolean }>;
  verifyDevice: (code: string, email: string) => Promise<void>;
  logout: () => Promise<void>;
  setCurrentStore: (store: Store) => void;
  refreshStores: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [stores, setStores] = useState<Store[]>([]);
  const [currentStore, setCurrentStore] = useState<Store | null>(null);

  const refreshStores = useCallback(async () => {
    try {
      const storesList = await storesApi.list();
      setStores(storesList);
      if (storesList.length > 0 && !currentStore) {
        const savedStoreId = localStorage.getItem("current_store_id");
        const saved = storesList.find((s) => s.id === savedStoreId);
        setCurrentStore(saved || storesList[0]);
      }
    } catch {
      // user may not have stores yet
    }
  }, [currentStore]);

  useEffect(() => {
    const token = getAccessToken();
    if (token) {
      // We have a stored token, assume authenticated
      // In a real app we'd validate the token
      setUser({ email: localStorage.getItem("user_email") || "" });
      refreshStores().finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, []);

  const handleSetCurrentStore = useCallback((store: Store) => {
    setCurrentStore(store);
    localStorage.setItem("current_store_id", store.id);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const result = await authApi.login({ email, password });
      setAccessToken(result.access_token);
      localStorage.setItem("user_email", email);
      setUser({ email });
      await refreshStores();
      return {};
    } catch (error: any) {
      if (error.status === 403 && error.body?.requiresDeviceVerification) {
        return { requiresDeviceVerification: true };
      }
      throw error;
    }
  }, [refreshStores]);

  const verifyDevice = useCallback(async (code: string, email: string) => {
    const result = await authApi.verifyDevice({ code, email });
    setAccessToken(result.access_token);
    localStorage.setItem("user_email", email);
    setUser({ email });
    await refreshStores();
  }, [refreshStores]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore
    }
    setAccessToken(null);
    localStorage.removeItem("user_email");
    localStorage.removeItem("current_store_id");
    setUser(null);
    setStores([]);
    setCurrentStore(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        currentStore,
        stores,
        login,
        verifyDevice,
        logout,
        setCurrentStore,
        refreshStores,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
