import type { UserRole } from '@prisma/client';

export type RequestUser = {
  id: string;
  roles: UserRole[];
  deviceId: string;
};

declare global {
  namespace Express {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface User extends RequestUser {}
  }
}

export {};
