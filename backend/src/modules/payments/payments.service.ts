import { BadRequestException, Injectable } from '@nestjs/common';
import { OrderStatus, PaymentStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

/** Confirma pagamento mock (útil em dev; em produção use webhooks). */
@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async confirmMockPayment(orderId: string) {
    return this.prisma.$transaction(async (tx) => {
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
        return { orderId, alreadyPaid: true };
      }
      if (order.status !== OrderStatus.CREATED) {
        throw new BadRequestException('Order cannot be paid in current state');
      }

      await tx.payment.update({
        where: { id: order.payment.id },
        data: {
          status: PaymentStatus.PAID,
          providerReference: `mock_${orderId}`,
        },
      });
      await tx.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.PAID },
      });

      return { orderId, paid: true };
    });
  }
}
