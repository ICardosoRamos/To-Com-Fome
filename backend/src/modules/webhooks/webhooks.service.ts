import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OrderStatus, PaymentStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { RealtimeEmitterService } from '../realtime/realtime-emitter.service';
import { PaymentWebhookDto } from './dto/payment-webhook.dto';
import { createHash } from 'node:crypto';

@Injectable()
export class WebhooksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly realtime: RealtimeEmitterService,
  ) {}

  validateSecret(headerSecret: string | undefined) {
    const expected = this.config.get<string>(
      'security.paymentWebhookSecret',
      '',
    );
    if (!expected) {
      throw new UnauthorizedException('Webhook secret not configured');
    }
    if (!headerSecret || headerSecret !== expected) {
      throw new UnauthorizedException('Invalid webhook secret');
    }
  }

  async handleMockPaymentWebhook(dto: PaymentWebhookDto) {
    const provider = 'MOCK';
    const payloadHash = createHash('sha256')
      .update(`${dto.eventId}:${dto.orderId}:${dto.status}`)
      .digest('hex');

    const existing = await this.prisma.processedWebhook.findUnique({
      where: {
        provider_externalEventId: {
          provider,
          externalEventId: dto.eventId,
        },
      },
    });
    if (existing) {
      return { ok: true, duplicate: true };
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.processedWebhook.create({
        data: {
          provider,
          externalEventId: dto.eventId,
          payloadHash,
        },
      });

      const order = await tx.order.findUnique({
        where: { id: dto.orderId },
        include: { payment: true },
      });
      if (!order?.payment) {
        throw new BadRequestException('Order or payment not found');
      }

      if (dto.status === 'paid') {
        await tx.payment.update({
          where: { id: order.payment.id },
          data: {
            status: PaymentStatus.PAID,
            providerReference: dto.providerReference ?? `wh_${dto.eventId}`,
          },
        });
        if (order.status === OrderStatus.CREATED) {
          await tx.order.update({
            where: { id: order.id },
            data: { status: OrderStatus.PAID },
          });
        }
        return;
      }

      if (dto.status === 'failed') {
        await tx.payment.update({
          where: { id: order.payment.id },
          data: { status: PaymentStatus.FAILED },
        });
        return;
      }

      if (dto.status === 'refunded') {
        await tx.payment.update({
          where: { id: order.payment.id },
          data: { status: PaymentStatus.REFUNDED },
        });
        return;
      }
    });

    if (dto.status === 'paid') {
      const order = await this.prisma.order.findUnique({
        where: { id: dto.orderId },
      });
      if (order) {
        this.realtime.emitOrderEvent({
          event: 'order.updated',
          orderId: order.id,
          status: order.status,
          storeId: order.storeId,
          customerId: order.customerId,
        });
      }
    }

    return { ok: true, duplicate: false };
  }
}
