import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { hasRole } from '../../common/auth/user-roles';
import { PrismaService } from '../../prisma/prisma.service';
import { StartCourierSessionDto } from './dto/start-courier-session.dto';

@Injectable()
export class CourierSessionsService {
  constructor(private readonly prisma: PrismaService) {}

  async startSession(
    userId: string,
    roles: UserRole[],
    dto: StartCourierSessionDto,
  ) {
    if (!hasRole(roles, UserRole.COURIER)) {
      throw new ForbiddenException('Only couriers can start sessions');
    }

    const endsAt = new Date(dto.endsAt);
    if (Number.isNaN(endsAt.getTime())) {
      throw new BadRequestException('Invalid endsAt');
    }
    if (endsAt <= new Date()) {
      throw new BadRequestException('endsAt must be in the future');
    }

    await this.closeStaleSessions(userId);

    const stores = await this.prisma.store.findMany({
      where: { id: { in: dto.storeIds }, isActive: true },
    });
    if (stores.length !== dto.storeIds.length) {
      throw new BadRequestException(
        'One or more stores are invalid or inactive',
      );
    }

    // Dono que também atua como motoboy só pode operar nas próprias lojas.
    if (hasRole(roles, UserRole.STORE_ADMIN)) {
      const ownedStoreIds = new Set(
        stores.filter((s) => s.ownerId === userId).map((s) => s.id),
      );
      const hasForeignStore = dto.storeIds.some((id) => !ownedStoreIds.has(id));
      if (hasForeignStore) {
        throw new ForbiddenException(
          'Store admins can only start courier sessions for their own stores',
        );
      }
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.courierSession.updateMany({
        where: { courierId: userId, endedAt: null },
        data: { endedAt: new Date() },
      });

      return tx.courierSession.create({
        data: {
          courierId: userId,
          endsAt,
          stores: {
            create: dto.storeIds.map((storeId) => ({ storeId })),
          },
        },
        include: { stores: true },
      });
    });
  }

  async endCurrent(userId: string, roles: UserRole[]) {
    if (!hasRole(roles, UserRole.COURIER)) {
      throw new ForbiddenException('Only couriers can end sessions');
    }
    const res = await this.prisma.courierSession.updateMany({
      where: { courierId: userId, endedAt: null },
      data: { endedAt: new Date() },
    });
    return { ended: res.count };
  }

  async current(userId: string, roles: UserRole[]) {
    if (!hasRole(roles, UserRole.COURIER)) {
      throw new ForbiddenException('Only couriers can view sessions');
    }
    const now = new Date();
    return this.prisma.courierSession.findFirst({
      where: {
        courierId: userId,
        endedAt: null,
        endsAt: { gt: now },
      },
      include: { stores: { include: { store: true } } },
      orderBy: { startedAt: 'desc' },
    });
  }

  private async closeStaleSessions(courierId: string) {
    const now = new Date();
    await this.prisma.courierSession.updateMany({
      where: {
        courierId,
        endedAt: null,
        endsAt: { lte: now },
      },
      data: { endedAt: now },
    });
  }
}
