import { getApiBaseUrl } from '@/api/env';
import { readJson } from '@/api/json';

export type RegisterStoreResponse = {
  store: { id: string; name: string; slug?: string };
  accessToken: string;
  user: {
    id: string;
    email: string;
    roles: string[];
    fullName?: string | null;
  };
};

/** POST /auth/register-store — cadastro de loja + confirmação de e-mail/senha (fluxo público). */
export async function registerStoreWithAccount(body: {
  email: string;
  password: string;
  deviceId: string;
  deviceLabel?: string;
  store: {
    name: string;
    addressLine1?: string;
    description?: string;
    slug?: string;
  };
}): Promise<RegisterStoreResponse> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/auth/register-store`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await readJson<RegisterStoreResponse | { message?: string | string[] }>(
    res,
  );
  if (!res.ok) {
    const err = new Error(
      typeof data === 'object' && data && 'message' in data
        ? Array.isArray((data as { message: string | string[] }).message)
          ? (data as { message: string[] }).message.join(' ')
          : String((data as { message?: string }).message)
        : res.statusText,
    ) as Error & { status?: number; body?: unknown };
    err.status = res.status;
    err.body = data;
    throw err;
  }
  return data as RegisterStoreResponse;
}
