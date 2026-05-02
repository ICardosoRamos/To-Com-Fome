import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, UserRole } from '@prisma/client';
import { hasRole } from '../../common/auth/user-roles';
import { PrismaService } from '../../prisma/prisma.service';
import { MenuSelectionsService } from '../menu/menu-selections.service';
import { MenuLineSelectionsDto } from '../menu/dto/menu-line-selections.dto';
import { OrdersService } from '../orders/orders.service';
import { CheckoutCartDto } from './dto/checkout-cart.dto';
import { UpsertCartItemDto } from './dto/upsert-cart-item.dto';

@Injectable()
export class CartService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService,
    private readonly menuSelections: MenuSelectionsService,
  ) {}

  async getMine(userId: string, roles: UserRole[]) {
    this.assertCustomer(roles);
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

  async upsertItem(userId: string, roles: UserRole[], dto: UpsertCartItemDto) {
    this.assertCustomer(roles);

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

    await this.menuSelections.resolveSelectionsForLine(
      item.storeId,
      item.id,
      dto.selections,
    );
    const selectionKey = this.menuSelections.selectionsKey(dto.selections);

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

      const candidates = await tx.cartItem.findMany({
        where: { cartId: cart.id, menuItemId: item.id },
      });
      const match = candidates.find(
        (c) =>
          this.menuSelections.selectionsKey(
            c.optionsJson as unknown as MenuLineSelectionsDto | undefined,
          ) === selectionKey,
      );

      if (match) {
        await tx.cartItem.update({
          where: { id: match.id },
          data: { quantity: dto.quantity },
        });
      } else {
        await tx.cartItem.create({
          data: {
            cartId: cart.id,
            menuItemId: item.id,
            quantity: dto.quantity,
            ...(dto.selections
              ? {
                  optionsJson: JSON.parse(
                    JSON.stringify(dto.selections),
                  ) as Prisma.InputJsonValue,
                }
              : {}),
          },
        });
      }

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

  async removeItem(userId: string, roles: UserRole[], cartItemId: string) {
    this.assertCustomer(roles);

    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: { items: true },
    });
    if (!cart) {
      return null;
    }

    const hit = cart.items.find((i) => i.id === cartItemId);
    if (!hit) {
      throw new NotFoundException('Cart line not found');
    }

    await this.prisma.cartItem.delete({ where: { id: cartItemId } });

    return this.cleanupIfEmpty(cart.id);
  }

  async clearMine(userId: string, roles: UserRole[]) {
    this.assertCustomer(roles);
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

  async checkout(userId: string, roles: UserRole[], dto: CheckoutCartDto) {
    this.assertCustomer(roles);
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: { items: true },
    });
    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    const order = await this.orders.create(userId, roles, {
      storeId: cart.storeId,
      items: cart.items.map((i) => ({
        menuItemId: i.menuItemId,
        quantity: i.quantity,
        selections:
          i.optionsJson && i.optionsJson !== null
            ? (i.optionsJson as unknown as MenuLineSelectionsDto)
            : undefined,
      })),
      deliveryAddress: dto.deliveryAddress,
      deliveryNotes: dto.deliveryNotes,
      paymentMethod: dto.paymentMethod,
    });

    await this.clearByUserId(userId);
    return order;
  }

  private assertCustomer(roles: UserRole[]) {
    if (!hasRole(roles, UserRole.CUSTOMER)) {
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
