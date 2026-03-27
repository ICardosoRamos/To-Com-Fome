import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { OrdersService } from '../orders/orders.service';
import { CheckoutCartDto } from './dto/checkout-cart.dto';
import { UpsertCartItemDto } from './dto/upsert-cart-item.dto';

@Injectable()
export class CartService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService,
  ) {}

  async getMine(userId: string, role: UserRole) {
    this.assertCustomer(role);
    return this.prisma.cart.findUnique({
      where: { userId },
      include: {
        store: true,
        items: {
          include: { menuItem: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
  }

  async upsertItem(userId: string, role: UserRole, dto: UpsertCartItemDto) {
    this.assertCustomer(role);

    const item = await this.prisma.menuItem.findUnique({
      where: { id: dto.menuItemId },
      include: { store: true },
    });
    if (!item || !item.isAvailable) {
      throw new NotFoundException('Menu item not found or unavailable');
    }
    if (!item.store.isActive) {
      throw new BadRequestException('Store is not active');
    }

    return this.prisma.$transaction(async (tx) => {
      let cart = await tx.cart.findUnique({
        where: { userId },
        include: { items: true },
      });

      if (!cart) {
        cart = await tx.cart.create({
          data: {
            userId,
            storeId: item.storeId,
          },
          include: { items: true },
        });
      }

      if (cart.storeId !== item.storeId) {
        throw new ConflictException(
          'Cart already has items from another store. Clear it first.',
        );
      }

      await tx.cartItem.upsert({
        where: {
          cartId_menuItemId: {
            cartId: cart.id,
            menuItemId: item.id,
          },
        },
        update: { quantity: dto.quantity },
        create: {
          cartId: cart.id,
          menuItemId: item.id,
          quantity: dto.quantity,
        },
      });

      return tx.cart.findUnique({
        where: { id: cart.id },
        include: {
          store: true,
          items: {
            include: { menuItem: true },
            orderBy: { createdAt: 'asc' },
          },
        },
      });
    });
  }

  async removeItem(userId: string, role: UserRole, menuItemId: string) {
    this.assertCustomer(role);

    const cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (!cart) {
      return null;
    }

    await this.prisma.cartItem.deleteMany({
      where: { cartId: cart.id, menuItemId },
    });

    return this.cleanupIfEmpty(cart.id);
  }

  async clearMine(userId: string, role: UserRole) {
    this.assertCustomer(role);
    await this.clearByUserId(userId);
    return { cleared: true };
  }

  async clearByUserId(userId: string) {
    const cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (!cart) {
      return;
    }
    await this.prisma.cart.delete({ where: { id: cart.id } });
  }

  async checkout(userId: string, role: UserRole, dto: CheckoutCartDto) {
    this.assertCustomer(role);
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: { items: true },
    });
    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    const order = await this.orders.create(userId, role, {
      storeId: cart.storeId,
      items: cart.items.map((i) => ({
        menuItemId: i.menuItemId,
        quantity: i.quantity,
      })),
      deliveryAddress: dto.deliveryAddress,
      deliveryNotes: dto.deliveryNotes,
      paymentMethod: dto.paymentMethod,
    });

    await this.clearByUserId(userId);
    return order;
  }

  private assertCustomer(role: UserRole) {
    if (role !== UserRole.CUSTOMER) {
      throw new ForbiddenException('Only customers can manage cart');
    }
  }

  private async cleanupIfEmpty(cartId: string) {
    const count = await this.prisma.cartItem.count({ where: { cartId } });
    if (count === 0) {
      await this.prisma.cart.delete({ where: { id: cartId } });
      return null;
    }
    return this.prisma.cart.findUnique({
      where: { id: cartId },
      include: {
        store: true,
        items: {
          include: { menuItem: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
  }
}
