import { UserRole } from '@prisma/client';

export function hasRole(roles: UserRole[], role: UserRole): boolean {
  return roles.includes(role);
}

export function hasAnyRole(roles: UserRole[], ...check: UserRole[]): boolean {
  return check.some((r) => roles.includes(r));
}

/** Mesmo conjunto de papéis (ordem irrelevante). */
export function sameRoles(a: UserRole[], b: UserRole[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.every((v, i) => v === sb[i]);
}

/** Só cliente — fluxo de verificação de dispositivo no login. */
export function isOnlyCustomer(roles: UserRole[]): boolean {
  return roles.length === 1 && roles[0] === UserRole.CUSTOMER;
}
