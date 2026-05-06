import { Injectable } from '@nestjs/common';
import { OrderStatus } from '@prisma/client';
import type { Server } from 'socket.io';

export type OrderRealtimeEventPayload = {
  event: 'order.created' | 'order.updated';
  orderId: string;
  status: OrderStatus;
  storeId: string;
  customerId: string;
};

@Injectable()
export class RealtimeEmitterService {
  private io: Server | null = null;

  attachServer(server: Server) {
    this.io = server;
  }

  emitOrderEvent(payload: OrderRealtimeEventPayload) {
    if (!this.io) {
      return;
    }
    this.io.to(`store:${payload.storeId}`).emit('order.event', payload);
    this.io.to(`customer:${payload.customerId}`).emit('order.event', payload);
  }
}
