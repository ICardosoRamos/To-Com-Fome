import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import type { RealtimeSocket } from '../../types/realtime-socket.types';
import { sameRoles } from '../../common/auth/user-roles';
import type { JwtAccessPayload } from '../auth/jwt.strategy';
import { PrismaService } from '../../prisma/prisma.service';
import { StoresService } from '../stores/stores.service';
import { JoinStoreDto } from './dto/join-store.dto';
import { RealtimeEmitterService } from './realtime-emitter.service';

function extractBearerToken(socket: Socket): string | undefined {
  const auth = socket.handshake.auth as { token?: string } | undefined;
  if (auth?.token && typeof auth.token === 'string') {
    return auth.token;
  }
  const header = socket.handshake.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  const q = socket.handshake.query.token;
  if (typeof q === 'string') {
    return q;
  }
  if (Array.isArray(q) && typeof q[0] === 'string') {
    return q[0];
  }
  return undefined;
}

@WebSocketGateway({
  namespace: '/realtime',
  cors: { origin: true, credentials: true },
})
export class RealtimeGateway implements OnGatewayInit {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly stores: StoresService,
    private readonly realtime: RealtimeEmitterService,
  ) {}

  afterInit(server: Server) {
    /**
     * Autenticação no middleware garante `client.data.user` antes de qualquer
     * evento do cliente — evita corrida com `joinStore` disparado no `connect`.
     */
    server.use(async (socket, next) => {
      try {
        await this.authenticateSocket(socket as RealtimeSocket);
        next();
      } catch (e) {
        this.logger.warn(`WS auth failed: ${(e as Error).message}`);
        next(new Error('Unauthorized'));
      }
    });
    this.realtime.attachServer(server);
  }

  private async authenticateSocket(client: RealtimeSocket): Promise<void> {
    const token = extractBearerToken(client);
    if (!token) {
      throw new Error('No token');
    }
    const payload = await this.jwt.verifyAsync<JwtAccessPayload>(token, {
      secret: this.config.getOrThrow<string>('jwt.secret'),
    });
    if (!payload.roles?.length) {
      throw new Error('Invalid session');
    }
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        roles: true,
        sessionVersion: true,
        trustedDeviceId: true,
      },
    });
    if (!user) {
      throw new Error('User not found');
    }
    if (!sameRoles(user.roles, payload.roles)) {
      throw new Error('Invalid session');
    }
    if (user.sessionVersion !== payload.sv) {
      throw new Error('Session expired');
    }
    if (user.trustedDeviceId && user.trustedDeviceId !== payload.did) {
      throw new Error('Invalid device');
    }
    client.data.user = {
      id: payload.sub,
      roles: payload.roles,
      deviceId: payload.did,
    };
  }

  @SubscribeMessage('joinStore')
  async joinStore(
    @ConnectedSocket() client: RealtimeSocket,
    @MessageBody() body: JoinStoreDto,
  ) {
    const user = client.data.user;
    if (!user) {
      return { ok: false, error: 'unauthorized' };
    }
    try {
      await this.stores.assertStoreWriteAccess(
        body.storeId,
        user.id,
        user.roles,
      );
    } catch {
      return { ok: false, error: 'forbidden' };
    }
    const room = `store:${body.storeId}`;
    await client.join(room);
    return { ok: true, room };
  }

  @SubscribeMessage('joinCustomer')
  async joinCustomer(@ConnectedSocket() client: RealtimeSocket) {
    const user = client.data.user;
    if (!user) {
      return { ok: false, error: 'unauthorized' };
    }
    const room = `customer:${user.id}`;
    await client.join(room);
    return { ok: true, room };
  }
}
