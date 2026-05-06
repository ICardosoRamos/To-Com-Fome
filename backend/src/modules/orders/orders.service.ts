import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  Prisma,
  UserRole,
} from '@prisma/client';
import { hasRole, hasAnyRole } from '../../common/auth/user-roles';
import { ACTIVE_ORDER_STATUSES } from '../../common/constants/orders';
import { PrismaService } from '../../prisma/prisma.service';
import { MenuSelectionsService } from '../menu/menu-selections.service';
import {
  RealtimeEmitterService,
  type OrderRealtimeEventPayload,
} from '../realtime/realtime-emitter.service';
import { StoresService } from '../stores/stores.service';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { ScanOrderDto } from './dto/scan-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { randomBytes } from 'node:crypto';

const MAX_ACTIVE_ORDERS_PER_CUSTOMER = 2;

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stores: StoresService,
    private readonly menuSelections: MenuSelectionsService,
    private readonly realtime: RealtimeEmitterService,
  ) {}

  private emitOrderEvent(payload: OrderRealtimeEventPayload) {
    this.realtime.emitOrderEvent(payload);
  }

  async listMine(customerId: string) {
    return this.prisma.order.findMany({
      where: { customerId },
      orderBy: { createdAt: 'desc' },
      include: { items: true, payment: true },
    });
  }

  async listForStore(storeId: string, userId: string, roles: UserRole[]) {
    await this.stores.assertStoreWriteAccess(storeId, userId, roles);
    return this.prisma.order.findMany({
      where: { storeId },
      orderBy: { createdAt: 'desc' },
      include: { items: true, payment: true, customer: true },
    });
  }

  async getById(orderId: string, user: Express.User) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, payment: true, store: true },
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    await this.assertOrderReadable(order, user);
    return order;
  }

  async create(customerId: string, roles: UserRole[], dto: CreateOrderDto) {
    if (!hasRole(roles, UserRole.CUSTOMER)) {
      throw new ForbiddenException('Only customers can create orders');
    }

    const activeCount = await this.prisma.order.count({
      where: {
        customerId,
        status: { in: ACTIVE_ORDER_STATUSES },
      },
    });
    if (activeCount >= MAX_ACTIVE_ORDERS_PER_CUSTOMER) {
      throw new BadRequestException(
        `Limit of ${MAX_ACTIVE_ORDERS_PER_CUSTOMER} active orders reached`,
      );
    }

    const store = await this.stores.getById(dto.storeId);
    if (!store.isActive) {
      throw new BadRequestException('Store is not active');
    }
    if (!this.stores.isAcceptingOrdersNow(store)) {
      throw new BadRequestException('Store is not accepting orders');
    }

    const itemIds = [...new Set(dto.items.map((i) => i.menuItemId))];
    const menuRows = await this.prisma.menuItem.findMany({
      where: { id: { in: itemIds }, storeId: dto.storeId, isAvailable: true },
    });
    if (menuRows.length !== itemIds.length) {
      throw new BadRequestException('Invalid or unavailable menu items');
    }

    const byId = new Map(menuRows.map((m) => [m.id, m]));
    let subtotal = new Prisma.Decimal(0);
    const lineInputs: Prisma.OrderItemCreateWithoutOrderInput[] = [];

    for (const line of dto.items) {
      const item = byId.get(line.menuItemId);
      if (!item) {
        throw new BadRequestException('Invalid or unavailable menu items');
      }
      const resolved = await this.menuSelections.resolveSelectionsForLine(
        dto.storeId,
        line.menuItemId,
        line.selections,
      );
      const nameSnapshot = resolved.summaryTail
        ? `${item.name} — ${resolved.summaryTail}`
        : item.name;
      const lineTotal = resolved.unitPrice.mul(line.quantity);
      subtotal = subtotal.add(lineTotal);
      lineInputs.push({
        menuItem: { connect: { id: item.id } },
        nameSnapshot,
        unitPrice: resolved.unitPrice,
        quantity: line.quantity,
        optionsJson:
          resolved.optionsSnapshot === null
            ? Prisma.JsonNull
            : (resolved.optionsSnapshot as unknown as Prisma.InputJsonValue),
      });
    }

    const deliveryFee = store.deliveryFee;
    const total = subtotal.add(deliveryFee);

    const created = await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          storeId: dto.storeId,
          customerId,
          status: OrderStatus.PENDING_ACCEPTANCE,
          subtotal,
          deliveryFee,
          total,
          deliveryAddress: dto.deliveryAddress,
          deliveryNotes: dto.deliveryNotes,
          items: { create: lineInputs },
          payment: {
            create: {
              method: dto.paymentMethod,
              status: PaymentStatus.PENDING,
              amount: total,
              provider: PaymentProvider.MOCK,
            },
          },
        },
        include: { items: true, payment: true },
      });
      return order;
    });

    this.emitOrderEvent({
      event: 'order.created',
      orderId: created.id,
      status: created.status,
      storeId: created.storeId,
      customerId: created.customerId,
    });

    return created;
  }

  async respondAsStore(
    orderId: string,
    user: Express.User,
    decision: 'accept' | 'reject',
  ) {
    const order = await this.requireOrder(orderId);
    await this.stores.assertStoreWriteAccess(
      order.storeId,
      user.id,
      user.roles,
    );

    if (order.status !== OrderStatus.PENDING_ACCEPTANCE) {
      throw new BadRequestException('Order is not awaiting store response');
    }

    if (decision === 'reject') {
      const updated = await this.prisma.$transaction(async (tx) => {
        await tx.payment.updateMany({
          where: { orderId: order.id },
          data: { status: PaymentStatus.CANCELED },
        });
        return tx.order.update({
          where: { id: order.id },
          data: { status: OrderStatus.REJECTED },
          include: { items: true, payment: true },
        });
      });

      this.emitOrderEvent({
        event: 'order.updated',
        orderId: updated.id,
        status: updated.status,
        storeId: updated.storeId,
        customerId: updated.customerId,
      });

      return updated;
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const current = await tx.order.findUnique({
        where: { id: order.id },
        include: { payment: true },
      });
      if (!current?.payment) {
        throw new BadRequestException('Order has no payment record');
      }
      if (current.payment.status !== PaymentStatus.PAID) {
        await tx.payment.update({
          where: { id: current.payment.id },
          data: {
            status: PaymentStatus.PAID,
            providerReference: `accept_${order.id}`,
          },
        });
      }
      return tx.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.ACCEPTED },
        include: { items: true, payment: true },
      });
    });

    this.emitOrderEvent({
      event: 'order.updated',
      orderId: updated.id,
      status: updated.status,
      storeId: updated.storeId,
      customerId: updated.customerId,
    });

    return updated;
  }

  async updateStoreStatus(
    orderId: string,
    user: Express.User,
    dto: UpdateOrderStatusDto,
  ) {
    const order = await this.requireOrder(orderId);
    await this.stores.assertStoreWriteAccess(
      order.storeId,
      user.id,
      user.roles,
    );

    if (
      order.status === OrderStatus.CANCELED ||
      order.status === OrderStatus.DELIVERED ||
      order.status === OrderStatus.REJECTED ||
      order.status === OrderStatus.PENDING_ACCEPTANCE
    ) {
      throw new BadRequestException('Order cannot change status');
    }

    if (dto.status === OrderStatus.PREPARING) {
      if (
        order.status !== OrderStatus.PAID &&
        order.status !== OrderStatus.ACCEPTED
      ) {
        throw new BadRequestException(
          'Order must be accepted/paid before preparing',
        );
      }
      const next = await this.prisma.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.PREPARING },
        include: { items: true, payment: true },
      });
      this.emitOrderEvent({
        event: 'order.updated',
        orderId: next.id,
        status: next.status,
        storeId: next.storeId,
        customerId: next.customerId,
      });
      return next;
    }

    if (dto.status === OrderStatus.READY) {
      const allowed: OrderStatus[] = [
        OrderStatus.PAID,
        OrderStatus.ACCEPTED,
        OrderStatus.PREPARING,
        OrderStatus.WAITING_AT_STORE,
      ];
      if (!allowed.includes(order.status)) {
        throw new BadRequestException('Invalid transition to READY');
      }
      let next: Prisma.OrderGetPayload<{
        include: { items: true; payment: true };
      }>;
      if (
        order.status === OrderStatus.WAITING_AT_STORE &&
        order.assignedCourierId
      ) {
        next = await this.prisma.order.update({
          where: { id: order.id },
          data: { status: OrderStatus.ASSIGNED },
          include: { items: true, payment: true },
        });
      } else {
        next = await this.prisma.order.update({
          where: { id: order.id },
          data: { status: OrderStatus.READY },
          include: { items: true, payment: true },
        });
      }
      this.emitOrderEvent({
        event: 'order.updated',
        orderId: next.id,
        status: next.status,
        storeId: next.storeId,
        customerId: next.customerId,
      });
      return next;
    }

    throw new BadRequestException('Unsupported status');
  }

  async cancelByStore(
    orderId: string,
    user: Express.User,
    dto: CancelOrderDto,
  ) {
    const order = await this.requireOrder(orderId);
    await this.stores.assertStoreWriteAccess(
      order.storeId,
      user.id,
      user.roles,
    );

    if (
      order.status === OrderStatus.DELIVERED ||
      order.status === OrderStatus.CANCELED ||
      order.status === OrderStatus.REJECTED
    ) {
      throw new BadRequestException('Order cannot be canceled');
    }

    const canceled = await this.prisma.$transaction(async (tx) => {
      await tx.payment.updateMany({
        where: { orderId: order.id },
        data: { status: PaymentStatus.CANCELED },
      });
      return tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.CANCELED,
          cancelReason: dto.reason,
        },
        include: { items: true, payment: true },
      });
    });

    this.emitOrderEvent({
      event: 'order.updated',
      orderId: canceled.id,
      status: canceled.status,
      storeId: canceled.storeId,
      customerId: canceled.customerId,
    });

    return canceled;
  }

  async issueAssignmentToken(orderId: string, user: Express.User) {
    const order = await this.requireOrder(orderId);
    await this.stores.assertStoreWriteAccess(
      order.storeId,
      user.id,
      user.roles,
    );

    const allowed: OrderStatus[] = [
      OrderStatus.PAID,
      OrderStatus.ACCEPTED,
      OrderStatus.PREPARING,
      OrderStatus.READY,
      OrderStatus.WAITING_AT_STORE,
      OrderStatus.ASSIGNED,
    ];
    if (!allowed.includes(order.status)) {
      throw new BadRequestException('Order cannot expose assignment token yet');
    }

    const token = randomBytes(24).toString('hex');
    return this.prisma.order.update({
      where: { id: order.id },
      data: {
        assignmentToken: token,
        assignmentTokenAt: new Date(),
      },
      include: { items: true, payment: true },
    });
  }

  async scan(courierUserId: string, roles: UserRole[], dto: ScanOrderDto) {
    if (!hasRole(roles, UserRole.COURIER)) {
      throw new ForbiddenException('Only couriers can scan orders');
    }

    const session = await this.findActiveCourierSession(courierUserId);
    if (!session) {
      throw new BadRequestException('No active courier session');
    }

    const storeIds = session.stores.map((s) => s.storeId);
    const order = await this.prisma.order.findFirst({
      where: {
        assignmentToken: dto.token,
        storeId: { in: storeIds },
      },
      include: { store: true },
    });

    if (!order) {
      throw new NotFoundException('Invalid token or store not in session');
    }

    if (
      order.status === OrderStatus.CANCELED ||
      order.status === OrderStatus.DELIVERED ||
      order.status === OrderStatus.REJECTED
    ) {
      throw new BadRequestException('Order is closed');
    }

    if (order.assignmentLockedAt) {
      if (order.assignmentLockedById !== courierUserId) {
        throw new ConflictException(
          'Order already assigned to another courier',
        );
      }
      return this.prisma.order.findUniqueOrThrow({
        where: { id: order.id },
        include: { items: true, payment: true },
      });
    }

    const scannableForWait: OrderStatus[] = [
      OrderStatus.PAID,
      OrderStatus.ACCEPTED,
      OrderStatus.PREPARING,
      OrderStatus.READY,
    ];
    if (!scannableForWait.includes(order.status)) {
      throw new BadRequestException('Order is not ready for QR assignment');
    }

    let nextStatus: OrderStatus;
    if (order.status === OrderStatus.READY) {
      nextStatus = OrderStatus.ASSIGNED;
    } else {
      nextStatus = OrderStatus.WAITING_AT_STORE;
    }

    return this.prisma.order.update({
      where: { id: order.id },
      data: {
        status: nextStatus,
        assignedCourierId: courierUserId,
        assignmentLockedAt: new Date(),
        assignmentLockedById: courierUserId,
      },
      include: { items: true, payment: true },
    });
  }

  async updateCourierDeliveryStatus(
    orderId: string,
    courierUserId: string,
    roles: UserRole[],
    status: OrderStatus,
  ) {
    if (!hasRole(roles, UserRole.COURIER)) {
      throw new ForbiddenException('Only couriers can update delivery');
    }

    const allowed: OrderStatus[] = [
      OrderStatus.PICKED_UP,
      OrderStatus.DELIVERING,
      OrderStatus.DELIVERED,
    ];
    if (!allowed.includes(status)) {
      throw new BadRequestException('Invalid delivery status');
    }

    const order = await this.requireOrder(orderId);
    if (order.assignedCourierId !== courierUserId) {
      throw new ForbiddenException('You are not assigned to this order');
    }

    const transitions: Record<OrderStatus, OrderStatus[]> = {
      [OrderStatus.CREATED]: [],
      [OrderStatus.PENDING_ACCEPTANCE]: [],
      [OrderStatus.ACCEPTED]: [],
      [OrderStatus.REJECTED]: [],
      [OrderStatus.PAID]: [],
      [OrderStatus.PREPARING]: [],
      [OrderStatus.READY]: [OrderStatus.PICKED_UP],
      [OrderStatus.WAITING_AT_STORE]: [OrderStatus.PICKED_UP],
      [OrderStatus.ASSIGNED]: [OrderStatus.PICKED_UP],
      [OrderStatus.PICKED_UP]: [OrderStatus.DELIVERING],
      [OrderStatus.DELIVERING]: [OrderStatus.DELIVERED],
      [OrderStatus.DELIVERED]: [],
      [OrderStatus.CANCELED]: [],
    };

    const nextOk = transitions[order.status] ?? [];
    if (!nextOk.includes(status)) {
      throw new BadRequestException(
        `Cannot move from ${order.status} to ${status}`,
      );
    }

    return this.prisma.order.update({
      where: { id: order.id },
      data: { status },
      include: { items: true, payment: true },
    });
  }

  private async requireOrder(id: string) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    return order;
  }

  private async assertOrderReadable(
    order: {
      customerId: string;
      storeId: string;
      assignedCourierId: string | null;
    },
    user: Express.User,
  ) {
    if (
      hasRole(user.roles, UserRole.CUSTOMER) &&
      order.customerId === user.id
    ) {
      return;
    }
    if (
      hasRole(user.roles, UserRole.COURIER) &&
      order.assignedCourierId === user.id
    ) {
      return;
    }
    if (hasAnyRole(user.roles, UserRole.STORE_ADMIN, UserRole.STORE_STAFF)) {
      await this.stores.assertStoreWriteAccess(
        order.storeId,
        user.id,
        user.roles,
      );
      return;
    }
    throw new ForbiddenException('No access to this order');
  }

  private async findActiveCourierSession(courierId: string) {
    const now = new Date();
    return this.prisma.courierSession.findFirst({
      where: {
        courierId,
        endedAt: null,
        endsAt: { gt: now },
      },
      include: { stores: true },
      orderBy: { startedAt: 'desc' },
    });
  }
}
