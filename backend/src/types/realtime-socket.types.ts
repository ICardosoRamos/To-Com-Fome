import type { UserRole } from '@prisma/client';
import type { DefaultEventsMap, Socket } from 'socket.io';

/** Custom `Socket.data` shape (4th generic on `socket.io` `Socket`; default is `any`). */
export type RealtimeSocketData = {
  user?: {
    id: string;
    roles: UserRole[];
    deviceId: string;
  };
};

export type RealtimeSocket = Socket<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  RealtimeSocketData
>;
