import { getApiBaseUrl } from '@/api/env';
import { readJson } from '@/api/json';
import { getAccessToken } from '@/api/tokens';
import type { StoreListItem } from '@/api/types';

/** GET /stores/mine — lojas que o usuário pode gerenciar. */
export async function fetchStoresMine(): Promise<StoreListItem[]> {
  const token = getAccessToken();
  const res = await fetch(`${getApiBaseUrl()}/api/v1/stores/mine`, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) {
    const err = new Error(res.statusText) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return readJson<StoreListItem[]>(res);
}
