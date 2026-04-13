import { getApiBaseUrl } from '@/api/env';
import { readJson } from '@/api/json';

/** PATCH /stores/:id — OpenAPI client omits several fields in UpdateStoreDto; use raw fetch. */
export async function patchStoreJson(
  storeId: string,
  body: Record<string, unknown>,
  getToken: () => string | null,
): Promise<unknown> {
  const token = getToken();
  const res = await fetch(`${getApiBaseUrl()}/api/v1/stores/${storeId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = new Error(res.statusText) as Error & {
      status: number;
      body?: unknown;
    };
    err.status = res.status;
    try {
      err.body = await res.json();
    } catch {
      err.body = undefined;
    }
    throw err;
  }
  if (res.status === 204) return undefined;
  const ct = res.headers.get('content-type');
  if (ct?.includes('application/json')) {
    return readJson<unknown>(res);
  }
  return undefined;
}
