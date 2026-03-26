import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { StoresService } from '../stores/stores.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';

@Injectable()
export class MenuService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stores: StoresService,
  ) {}

  async listCategories(storeId: string) {
    await this.ensureStoreExists(storeId);
    return this.prisma.category.findMany({
      where: { storeId },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { menuItems: true } } },
    });
  }

  async createCategory(
    storeId: string,
    userId: string,
    role: UserRole,
    dto: CreateCategoryDto,
  ) {
    await this.stores.assertStoreWriteAccess(storeId, userId, role);
    return this.prisma.category.create({
      data: {
        storeId,
        name: dto.name,
        sortOrder: dto.sortOrder ?? 0,
      },
    });
  }

  async updateCategory(
    storeId: string,
    categoryId: string,
    userId: string,
    role: UserRole,
    dto: UpdateCategoryDto,
  ) {
    await this.stores.assertStoreWriteAccess(storeId, userId, role);
    await this.getCategoryOrThrow(storeId, categoryId);
    return this.prisma.category.update({
      where: { id: categoryId },
      data: dto as Prisma.CategoryUpdateInput,
    });
  }

  async deleteCategory(
    storeId: string,
    categoryId: string,
    userId: string,
    role: UserRole,
  ) {
    await this.stores.assertStoreWriteAccess(storeId, userId, role);
    await this.getCategoryOrThrow(storeId, categoryId);
    await this.prisma.category.delete({ where: { id: categoryId } });
    return { deleted: true };
  }

  async listItems(storeId: string) {
    await this.ensureStoreExists(storeId);
    return this.prisma.menuItem.findMany({
      where: { storeId },
      orderBy: [{ name: 'asc' }],
    });
  }

  async createItem(
    storeId: string,
    userId: string,
    role: UserRole,
    dto: CreateMenuItemDto,
  ) {
    await this.stores.assertStoreWriteAccess(storeId, userId, role);
    if (dto.categoryId) {
      await this.getCategoryOrThrow(storeId, dto.categoryId);
    }

    return this.prisma.menuItem.create({
      data: {
        storeId,
        categoryId: dto.categoryId,
        name: dto.name,
        description: dto.description,
        price: new Prisma.Decimal(dto.price),
        isAvailable: dto.isAvailable ?? true,
      },
    });
  }

  async updateItem(
    storeId: string,
    itemId: string,
    userId: string,
    role: UserRole,
    dto: UpdateMenuItemDto,
  ) {
    await this.stores.assertStoreWriteAccess(storeId, userId, role);
    const item = await this.getItemOrThrow(storeId, itemId);

    if (dto.categoryId) {
      await this.getCategoryOrThrow(storeId, dto.categoryId);
    }

    const data: Prisma.MenuItemUpdateInput = {
      name: dto.name,
      description: dto.description,
      isAvailable: dto.isAvailable,
    };
    if (dto.categoryId !== undefined) {
      data.category = dto.categoryId
        ? { connect: { id: dto.categoryId } }
        : { disconnect: true };
    }
    if (dto.price !== undefined) {
      data.price = new Prisma.Decimal(dto.price);
    }

    return this.prisma.menuItem.update({
      where: { id: item.id },
      data,
    });
  }

  async deleteItem(
    storeId: string,
    itemId: string,
    userId: string,
    role: UserRole,
  ) {
    await this.stores.assertStoreWriteAccess(storeId, userId, role);
    await this.getItemOrThrow(storeId, itemId);
    await this.prisma.menuItem.delete({ where: { id: itemId } });
    return { deleted: true };
  }

  private async ensureStoreExists(storeId: string) {
    await this.stores.getById(storeId);
  }

  private async getCategoryOrThrow(storeId: string, categoryId: string) {
    const row = await this.prisma.category.findFirst({
      where: { id: categoryId, storeId },
    });
    if (!row) {
      throw new NotFoundException('Category not found');
    }
    return row;
  }

  private async getItemOrThrow(storeId: string, itemId: string) {
    const row = await this.prisma.menuItem.findFirst({
      where: { id: itemId, storeId },
    });
    if (!row) {
      throw new NotFoundException('Menu item not found');
    }
    return row;
  }
}
