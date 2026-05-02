/** Payload JWT de acesso (backend: `roles: UserRole[]`). */
export type JwtAccessPayloadShape = {
  sub: string;
  roles?: string[];
  /** Legado (token antigo com um papel só) */
  role?: string;
  sv: number;
  did: string;
};

/** Extrai lista de papéis do JWT (suporta `roles` ou `role` legado). */
export function getRolesFromPayload(
  token: string | null,
): string[] | null {
  const p = parseAccessTokenPayload(token);
  if (!p) return null;
  if (Array.isArray(p.roles) && p.roles.length > 0) {
    return p.roles;
  }
  if (typeof p.role === 'string' && p.role.length > 0) {
    return [p.role];
  }
  return null;
}

export function parseAccessTokenPayload(
  token: string | null,
): JwtAccessPayloadShape | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      '=',
    );
    const json = atob(padded);
    return JSON.parse(json) as JwtAccessPayloadShape;
  } catch {
    return null;
  }
}
