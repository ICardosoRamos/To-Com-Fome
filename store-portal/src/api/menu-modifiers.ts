import { getApiBaseUrl } from '@/api/env';
import { getAccessToken } from '@/api/tokens';

async function parseError(res: Response): Promise<Error> {
  const body = await res.text();
  let message = res.statusText;
  try {
    const j = JSON.parse(body) as { message?: string | string[] };
    if (j.message) {
      message = Array.isArray(j.message) ? j.message.join(' ') : j.message;
    }
  } catch {
    /* ignore */
  }
  const err = new Error(message) as Error & { status?: number };
  err.status = res.status;
  return err;
}

function headers() {
  const token = getAccessToken();
  if (!token) {
    throw new Error('Sessão expirada. Faça login novamente.');
  }
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

const base = (storeId: string) =>
  `${getApiBaseUrl()}/api/v1/stores/${storeId}`;

export async function createModifierGroupApi(
  storeId: string,
  menuItemId: string,
  body: { name: string; minSelect?: number; maxSelect?: number; sortOrder?: number },
): Promise<void> {
  const res = await fetch(
    `${base(storeId)}/menu-items/${menuItemId}/modifier-groups`,
    { method: 'POST', headers: headers(), body: JSON.stringify(body) },
  );
  if (!res.ok) throw await parseError(res);
}

export async function deleteModifierGroupApi(
  storeId: string,
  menuItemId: string,
  groupId: string,
): Promise<void> {
  const res = await fetch(
    `${base(storeId)}/menu-items/${menuItemId}/modifier-groups/${groupId}`,
    { method: 'DELETE', headers: headers() },
  );
  if (!res.ok) throw await parseError(res);
}

export async function createModifierOptionApi(
  storeId: string,
  menuItemId: string,
  groupId: string,
  body: {
    name: string;
    priceDelta?: number;
    sortOrder?: number;
    nestedMenuItemId?: string;
  },
): Promise<void> {
  const res = await fetch(
    `${base(storeId)}/menu-items/${menuItemId}/modifier-groups/${groupId}/options`,
    { method: 'POST', headers: headers(), body: JSON.stringify(body) },
  );
  if (!res.ok) throw await parseError(res);
}

export async function deleteModifierOptionApi(
  storeId: string,
  menuItemId: string,
  groupId: string,
  optionId: string,
): Promise<void> {
  const res = await fetch(
    `${base(storeId)}/menu-items/${menuItemId}/modifier-groups/${groupId}/options/${optionId}`,
    { method: 'DELETE', headers: headers() },
  );
  if (!res.ok) throw await parseError(res);
}

export async function updateModifierOptionNestedApi(
  storeId: string,
  menuItemId: string,
  groupId: string,
  optionId: string,
  nestedMenuItemId: string | null,
): Promise<void> {
  const res = await fetch(
    `${base(storeId)}/menu-items/${menuItemId}/modifier-groups/${groupId}/options/${optionId}`,
    {
      method: 'PATCH',
      headers: headers(),
      body: JSON.stringify(
        nestedMenuItemId
          ? { nestedMenuItemId }
          : { clearNested: true },
      ),
    },
  );
  if (!res.ok) throw await parseError(res);
}
