import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { OrdersService } from '../orders/orders.service';
import { CreateChatMessageDto } from './dto/create-chat-message.dto';

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService,
  ) {}

  async listMessages(orderId: string, user: Express.User) {
    await this.orders.getById(orderId, user);
    return this.prisma.chatMessage.findMany({
      where: { orderId },
      orderBy: { createdAt: 'asc' },
      include: { author: { select: { id: true, fullName: true, roles: true } } },
    });
  }

  async postMessage(
    orderId: string,
    user: Express.User,
    dto: CreateChatMessageDto,
  ) {
    await this.orders.getById(orderId, user);
    return this.prisma.chatMessage.create({
      data: {
        orderId,
        authorId: user.id,
        body: dto.body,
      },
      include: { author: { select: { id: true, fullName: true, roles: true } } },
    });
  }
}
