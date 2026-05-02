/** Papéis que podem usar o Portal do Restaurante (dono ou equipe). */
export const PORTAL_ALLOWED_ROLES = ['STORE_ADMIN', 'STORE_STAFF'] as const;

export type PortalAllowedRole = (typeof PORTAL_ALLOWED_ROLES)[number];

/** Um papel (legado / checagem pontual). */
export function isPortalAllowedRole(
  role: string | null | undefined,
): role is PortalAllowedRole {
  if (!role) return false;
  return (PORTAL_ALLOWED_ROLES as readonly string[]).includes(role);
}

/** Vários papéis: basta um permitido para o portal. */
export function isPortalAllowedRoles(
  roles: string[] | null | undefined,
): boolean {
  if (!roles?.length) return false;
  return roles.some((r) =>
    (PORTAL_ALLOWED_ROLES as readonly string[]).includes(r),
  );
}
