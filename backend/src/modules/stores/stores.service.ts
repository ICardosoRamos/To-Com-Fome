import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Store, UserRole } from '@prisma/client';
import { hasRole } from '../../common/auth/user-roles';
import {
  isAcceptingOrdersNow as computeAcceptingOrdersNow,
  type WeeklyHours,
} from '../../common/utils/store-hours';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateStoreDto } from './dto/create-store.dto';
import { UpdateStoreDto } from './dto/update-store.dto';
import { randomBytes } from 'node:crypto';

@Injectable()
export class StoresService {
  constructor(private readonly prisma: PrismaService) {}

  listPublic() {
    return this.prisma.store
      .findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          deliveryFee: true,
          minimumOrder: true,
          city: true,
          state: true,
          isActive: true,
          manualOpen: true,
          scheduleEnabled: true,
          timezone: true,
          weeklyHours: true,
        },
      })
      .then((rows) =>
        rows.map((s) => ({
          ...s,
          acceptingOrdersNow: this.isAcceptingOrdersNow(s),
        })),
      );
  }

  /** Considera isActive + manualOpen + horário automático (se scheduleEnabled). */
  isAcceptingOrdersNow(
    store: Pick<
      Store,
      'isActive' | 'manualOpen' | 'scheduleEnabled' | 'timezone' | 'weeklyHours'
    >,
  ): boolean {
    if (!store.isActive) {
      return false;
    }
    const hours = store.weeklyHours as WeeklyHours | null;
    return computeAcceptingOrdersNow(
      store.manualOpen,
      store.scheduleEnabled,
      store.timezone,
      hours,
    );
  }

  /** Lojas que o usuário pode gerenciar (dono e/ou equipe — união sem duplicar). */
  async listMine(userId: string, roles: UserRole[]) {
    const select = {
      id: true,
      name: true,
      slug: true,
      description: true,
      deliveryFee: true,
      minimumOrder: true,
      city: true,
      state: true,
      isActive: true,
      manualOpen: true,
      scheduleEnabled: true,
      timezone: true,
      weeklyHours: true,
    } as const;

    type StoreMineRow = Prisma.StoreGetPayload<{ select: typeof select }>;

    const byId = new Map<string, StoreMineRow>();

    if (hasRole(roles, UserRole.STORE_ADMIN)) {
      const owned = await this.prisma.store.findMany({
        where: { ownerId: userId },
        orderBy: { name: 'asc' },
        select,
      });
      for (const s of owned) {
        byId.set(s.id, s);
      }
    }
    if (hasRole(roles, UserRole.STORE_STAFF)) {
      const staffStores = await this.prisma.store.findMany({
        where: { staff: { some: { userId } } },
        orderBy: { name: 'asc' },
        select,
      });
      for (const s of staffStores) {
        byId.set(s.id, s);
      }
    }

    return Array.from(byId.values())
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((s) => ({
        ...s,
        acceptingOrdersNow: this.isAcceptingOrdersNow(s),
      }));
  }

  async getById(id: string) {
    const store = await this.prisma.store.findUnique({ where: { id } });
    if (!store) {
      throw new NotFoundException('Store not found');
    }
    return store;
  }

  async getByIdPublic(id: string) {
    const store = await this.getById(id);
    return {
      ...store,
      acceptingOrdersNow: this.isAcceptingOrdersNow(store),
    };
  }

  async create(ownerId: string, ownerRoles: UserRole[], dto: CreateStoreDto) {
    if (!hasRole(ownerRoles, UserRole.STORE_ADMIN)) {
      throw new ForbiddenException('Only store admins can create stores');
    }

    const slug = this.makeUniqueSlug(dto.name, dto.slug);
    try {
      return await this.prisma.store.create({
        data: {
          ownerId,
          name: dto.name,
          slug,
          description: dto.description,
          isActive: dto.isActive ?? true,
          manualOpen: dto.manualOpen ?? true,
          scheduleEnabled: dto.scheduleEnabled ?? false,
          timezone: dto.timezone ?? 'America/Sao_Paulo',
          weeklyHours: dto.weeklyHours
            ? (dto.weeklyHours as unknown as Prisma.InputJsonValue)
            : undefined,
          addressLine1: dto.addressLine1,
          city: dto.city,
          state: dto.state,
          postalCode: dto.postalCode,
          deliveryFee: new Prisma.Decimal(0),
          minimumOrder: new Prisma.Decimal(0),
        },
      });
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new ConflictException('Slug already in use');
      }
      throw e;
    }
  }

  async update(
    storeId: string,
    userId: string,
    userRoles: UserRole[],
    dto: UpdateStoreDto,
  ) {
    await this.assertStoreWriteAccess(storeId, userId, userRoles);

    const data: Prisma.StoreUpdateInput = {
      name: dto.name,
      slug: dto.slug ? this.slugify(dto.slug) : undefined,
      description: dto.description,
      isActive: dto.isActive,
      manualOpen: dto.manualOpen,
      scheduleEnabled: dto.scheduleEnabled,
      timezone: dto.timezone,
      weeklyHours:
        dto.weeklyHours === undefined
          ? undefined
          : dto.weeklyHours === null
            ? Prisma.JsonNull
            : (dto.weeklyHours as unknown as Prisma.InputJsonValue),
      addressLine1: dto.addressLine1,
      city: dto.city,
      state: dto.state,
      postalCode: dto.postalCode,
    };

    if (dto.deliveryFee !== undefined) {
      data.deliveryFee = new Prisma.Decimal(dto.deliveryFee);
    }
    if (dto.minimumOrder !== undefined) {
      data.minimumOrder = new Prisma.Decimal(dto.minimumOrder);
    }

    try {
      return await this.prisma.store.update({
        where: { id: storeId },
        data,
      });
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new ConflictException('Slug already in use');
      }
      throw e;
    }
  }

  async assertStoreWriteAccess(
    storeId: string,
    userId: string,
    userRoles: UserRole[],
  ) {
    const store = await this.getById(storeId);
    if (hasRole(userRoles, UserRole.STORE_ADMIN) && store.ownerId === userId) {
      return store;
    }
    if (hasRole(userRoles, UserRole.STORE_STAFF)) {
      const staff = await this.prisma.storeStaff.findFirst({
        where: { storeId, userId },
      });
      if (staff) {
        return store;
      }
    }
    throw new ForbiddenException('No access to this store');
  }

  private makeUniqueSlug(name: string, explicit?: string) {
    if (explicit?.trim().length) {
      return this.slugify(explicit);
    }
    const base = this.slugify(name);
    const suffix = randomBytes(3).toString('hex');
    return `${base || 'loja'}-${suffix}`;
  }

  private slugify(raw: string) {
    return raw
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 80);
  }
}
