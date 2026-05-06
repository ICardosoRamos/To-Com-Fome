import { OrderStatus } from '@prisma/client';

/** Pedidos that count toward the customer's "2 active orders" limit. */
export const ACTIVE_ORDER_STATUSES: OrderStatus[] = [
  OrderStatus.CREATED,
  OrderStatus.PENDING_ACCEPTANCE,
  OrderStatus.ACCEPTED,
  OrderStatus.PAID,
  OrderStatus.PREPARING,
  OrderStatus.READY,
  OrderStatus.ASSIGNED,
  OrderStatus.WAITING_AT_STORE,
  OrderStatus.PICKED_UP,
  OrderStatus.DELIVERING,
];
