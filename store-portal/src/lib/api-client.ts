const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

let accessToken: string | null = localStorage.getItem("access_token");

export function setAccessToken(token: string | null) {
  accessToken = token;
  if (token) {
    localStorage.setItem("access_token", token);
  } else {
    localStorage.removeItem("access_token");
  }
}

export function getAccessToken() {
  return accessToken;
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipAuth?: boolean;
}

export async function apiRequest<T = unknown>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { body, skipAuth = false, headers: extraHeaders, ...rest } = options;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((extraHeaders as Record<string, string>) || {}),
  };

  if (!skipAuth && accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }

  const url = `${API_BASE_URL}${path}`;

  const response = await fetch(url, {
    ...rest,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const error = new ApiError(
      errorBody.message || response.statusText,
      response.status,
      errorBody
    );
    throw error;
  }

  if (response.status === 204) return undefined as T;

  return response.json();
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public body: unknown
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// Auth API
export const authApi = {
  login: (data: { email: string; password: string }) =>
    apiRequest<{ access_token: string }>("/api/v1/auth/login", {
      method: "POST",
      body: data,
      skipAuth: true,
    }),

  register: (data: { email: string; password: string; name: string; role?: string }) =>
    apiRequest<{ access_token: string }>("/api/v1/auth/register", {
      method: "POST",
      body: data,
      skipAuth: true,
    }),

  verifyDevice: (data: { code: string; email: string }) =>
    apiRequest<{ access_token: string }>("/api/v1/auth/login/verify-device", {
      method: "POST",
      body: data,
      skipAuth: true,
    }),

  logout: () =>
    apiRequest("/api/v1/auth/logout", { method: "POST" }),
};

// Stores API
export const storesApi = {
  list: () => apiRequest<Store[]>("/api/v1/stores"),
  get: (id: string) => apiRequest<Store>(`/api/v1/stores/${id}`),
  create: (data: CreateStorePayload) =>
    apiRequest<Store>("/api/v1/stores", { method: "POST", body: data }),
  update: (id: string, data: Partial<CreateStorePayload>) =>
    apiRequest<Store>(`/api/v1/stores/${id}`, { method: "PATCH", body: data }),
};

// Menu API
export const menuApi = {
  getCategories: (storeId: string) =>
    apiRequest<Category[]>(`/api/v1/stores/${storeId}/categories`),
  createCategory: (storeId: string, data: { name: string; sortOrder?: number }) =>
    apiRequest<Category>(`/api/v1/stores/${storeId}/categories`, { method: "POST", body: data }),
  updateCategory: (storeId: string, categoryId: string, data: { name?: string; sortOrder?: number }) =>
    apiRequest<Category>(`/api/v1/stores/${storeId}/categories/${categoryId}`, { method: "PATCH", body: data }),
  deleteCategory: (storeId: string, categoryId: string) =>
    apiRequest(`/api/v1/stores/${storeId}/categories/${categoryId}`, { method: "DELETE" }),

  getItems: (storeId: string) =>
    apiRequest<MenuItem[]>(`/api/v1/stores/${storeId}/menu-items`),
  createItem: (storeId: string, data: CreateMenuItemPayload) =>
    apiRequest<MenuItem>(`/api/v1/stores/${storeId}/menu-items`, { method: "POST", body: data }),
  updateItem: (storeId: string, itemId: string, data: Partial<CreateMenuItemPayload>) =>
    apiRequest<MenuItem>(`/api/v1/stores/${storeId}/menu-items/${itemId}`, { method: "PATCH", body: data }),
  deleteItem: (storeId: string, itemId: string) =>
    apiRequest(`/api/v1/stores/${storeId}/menu-items/${itemId}`, { method: "DELETE" }),
};

// Types
export interface Store {
  id: string;
  name: string;
  cnpj: string;
  address?: string;
  phone?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateStorePayload {
  name: string;
  cnpj: string;
  address?: string;
  phone?: string;
}

export interface Category {
  id: string;
  name: string;
  sortOrder: number;
  storeId: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  available: boolean;
  categoryId: string;
  storeId: string;
}

export interface CreateMenuItemPayload {
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  available?: boolean;
  categoryId: string;
}
