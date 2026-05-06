import { BadRequestException, Injectable } from '@nestjs/common';
import { OrderStatus, PaymentStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { RealtimeEmitterService } from '../realtime/realtime-emitter.service';

/** Confirma pagamento mock (útil em dev; em produção use webhooks). */
@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeEmitterService,
  ) {}

  async confirmMockPayment(orderId: string) {
    const out = await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { payment: true },
      });
      if (!order) {
        throw new BadRequestException('Order not found');
      }
      if (!order.payment) {
        throw new BadRequestException('Order has no payment record');
      }
      if (order.payment.status === PaymentStatus.PAID) {
        return { kind: 'already' as const, order };
      }
      if (
        order.status !== OrderStatus.CREATED &&
        order.status !== OrderStatus.PENDING_ACCEPTANCE
      ) {
        throw new BadRequestException('Order cannot be paid in current state');
      }

      await tx.payment.update({
        where: { id: order.payment.id },
        data: {
          status: PaymentStatus.PAID,
          providerReference: `mock_${orderId}`,
        },
      });

      if (order.status === OrderStatus.CREATED) {
        await tx.order.update({
          where: { id: order.id },
          data: { status: OrderStatus.PAID },
        });
      }

      return {
        kind: 'paid' as const,
        order: await tx.order.findUniqueOrThrow({
          where: { id: orderId },
        }),
      };
    });

    if (out.kind === 'already') {
      return { orderId, alreadyPaid: true };
    }

    this.realtime.emitOrderEvent({
      event: 'order.updated',
      orderId: out.order.id,
      status: out.order.status,
      storeId: out.order.storeId,
      customerId: out.order.customerId,
    });

    return { orderId, paid: true };
  }
}
