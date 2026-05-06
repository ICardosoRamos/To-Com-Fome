import { AuthApi } from '@/api/generated/apis/AuthApi';
import { Configuration } from '@/api/generated/runtime';
import type { RegisterStoreDto } from '@/api/generated/models/RegisterStoreDto';
import { getApiBaseUrl } from '@/lib/api-env';
import { readJson } from '@/lib/api-json';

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

/** POST /auth/register-store — fluxo público (sem Bearer). */
export async function registerStoreWithAccount(
  body: RegisterStoreDto,
): Promise<RegisterStoreResponse> {
  const api = new AuthApi(new Configuration({ basePath: getApiBaseUrl() }));
  const raw = await api.authControllerRegisterStoreRaw({
    registerStoreDto: body,
  });
  const data = await readJson<RegisterStoreResponse | { message?: string | string[] }>(
    raw.raw,
  );
  if (!raw.raw.ok) {
    const err = new Error(
      typeof data === 'object' && data && 'message' in data
        ? Array.isArray((data as { message: string | string[] }).message)
          ? (data as { message: string[] }).message.join(' ')
          : String((data as { message?: string }).message)
        : raw.raw.statusText,
    ) as Error & { status?: number; body?: unknown };
    err.status = raw.raw.status;
    err.body = data;
    throw err;
  }
  return data as RegisterStoreResponse;
}
