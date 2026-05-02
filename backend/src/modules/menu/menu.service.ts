import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { StoresService } from '../stores/stores.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { CreateModifierGroupDto } from './dto/create-modifier-group.dto';
import { CreateModifierOptionDto } from './dto/create-modifier-option.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import { UpdateModifierGroupDto } from './dto/update-modifier-group.dto';
import { UpdateModifierOptionDto } from './dto/update-modifier-option.dto';

const modifierInclude: Prisma.MenuItemInclude = {
  modifierGroups: {
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: {
      options: {
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      },
    },
  },
};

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
    roles: UserRole[],
    dto: CreateCategoryDto,
  ) {
    await this.stores.assertStoreWriteAccess(storeId, userId, roles);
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
    roles: UserRole[],
    dto: UpdateCategoryDto,
  ) {
    await this.stores.assertStoreWriteAccess(storeId, userId, roles);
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
    roles: UserRole[],
  ) {
    await this.stores.assertStoreWriteAccess(storeId, userId, roles);
    await this.getCategoryOrThrow(storeId, categoryId);
    await this.prisma.category.delete({ where: { id: categoryId } });
    return { deleted: true };
  }

  async listItems(storeId: string, listedOnly?: boolean) {
    await this.ensureStoreExists(storeId);
    return this.prisma.menuItem.findMany({
      where: {
        storeId,
        ...(listedOnly ? { listedInMenu: true } : {}),
      },
      orderBy: [{ name: 'asc' }],
      include: modifierInclude,
    });
  }

  async createItem(
    storeId: string,
    userId: string,
    roles: UserRole[],
    dto: CreateMenuItemDto,
  ) {
    await this.stores.assertStoreWriteAccess(storeId, userId, roles);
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
        listedInMenu: dto.listedInMenu ?? true,
      },
      include: modifierInclude,
    });
  }

  async updateItem(
    storeId: string,
    itemId: string,
    userId: string,
    roles: UserRole[],
    dto: UpdateMenuItemDto,
  ) {
    await this.stores.assertStoreWriteAccess(storeId, userId, roles);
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
    if (dto.listedInMenu !== undefined) {
      data.listedInMenu = dto.listedInMenu;
    }

    return this.prisma.menuItem.update({
      where: { id: item.id },
      data,
      include: modifierInclude,
    });
  }

  async deleteItem(
    storeId: string,
    itemId: string,
    userId: string,
    roles: UserRole[],
  ) {
    await this.stores.assertStoreWriteAccess(storeId, userId, roles);
    await this.getItemOrThrow(storeId, itemId);
    await this.prisma.menuItem.delete({ where: { id: itemId } });
    return { deleted: true };
  }

  async createModifierGroup(
    storeId: string,
    menuItemId: string,
    userId: string,
    roles: UserRole[],
    dto: CreateModifierGroupDto,
  ) {
    await this.stores.assertStoreWriteAccess(storeId, userId, roles);
    await this.getItemOrThrow(storeId, menuItemId);
    return this.prisma.menuModifierGroup.create({
      data: {
        menuItemId,
        name: dto.name,
        minSelect: dto.minSelect ?? 0,
        maxSelect: dto.maxSelect ?? null,
        sortOrder: dto.sortOrder ?? 0,
      },
      include: { options: true },
    });
  }

  async updateModifierGroup(
    storeId: string,
    menuItemId: string,
    groupId: string,
    userId: string,
    roles: UserRole[],
    dto: UpdateModifierGroupDto,
  ) {
    await this.stores.assertStoreWriteAccess(storeId, userId, roles);
    const group = await this.prisma.menuModifierGroup.findFirst({
      where: { id: groupId, menuItemId, menuItem: { storeId } },
    });
    if (!group) {
      throw new NotFoundException('Modifier group not found');
    }
    return this.prisma.menuModifierGroup.update({
      where: { id: groupId },
      data: {
        name: dto.name,
        minSelect: dto.minSelect,
        maxSelect: dto.maxSelect,
        sortOrder: dto.sortOrder,
      },
      include: { options: { orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] } },
    });
  }

  async deleteModifierGroup(
    storeId: string,
    menuItemId: string,
    groupId: string,
    userId: string,
    roles: UserRole[],
  ) {
    await this.stores.assertStoreWriteAccess(storeId, userId, roles);
    const group = await this.prisma.menuModifierGroup.findFirst({
      where: { id: groupId, menuItemId, menuItem: { storeId } },
    });
    if (!group) {
      throw new NotFoundException('Modifier group not found');
    }
    await this.prisma.menuModifierGroup.delete({ where: { id: groupId } });
    return { deleted: true };
  }

  async createModifierOption(
    storeId: string,
    menuItemId: string,
    groupId: string,
    userId: string,
    roles: UserRole[],
    dto: CreateModifierOptionDto,
  ) {
    await this.stores.assertStoreWriteAccess(storeId, userId, roles);
    const group = await this.prisma.menuModifierGroup.findFirst({
      where: { id: groupId, menuItemId, menuItem: { storeId } },
    });
    if (!group) {
      throw new NotFoundException('Modifier group not found');
    }
    if (dto.nestedMenuItemId) {
      await this.assertNestedTargetOk(storeId, menuItemId, dto.nestedMenuItemId);
    }
    return this.prisma.menuModifierOption.create({
      data: {
        groupId,
        name: dto.name,
        priceDelta: new Prisma.Decimal(dto.priceDelta ?? 0),
        sortOrder: dto.sortOrder ?? 0,
        nestedMenuItemId: dto.nestedMenuItemId ?? null,
      },
    });
  }

  async updateModifierOption(
    storeId: string,
    menuItemId: string,
    groupId: string,
    optionId: string,
    userId: string,
    roles: UserRole[],
    dto: UpdateModifierOptionDto,
  ) {
    await this.stores.assertStoreWriteAccess(storeId, userId, roles);
    const option = await this.prisma.menuModifierOption.findFirst({
      where: {
        id: optionId,
        groupId,
        group: { menuItemId, menuItem: { storeId } },
      },
    });
    if (!option) {
      throw new NotFoundException('Modifier option not found');
    }

    let nextNestedId: string | null | undefined;
    if (dto.clearNested === true) {
      nextNestedId = null;
    } else if (dto.nestedMenuItemId !== undefined) {
      nextNestedId = dto.nestedMenuItemId;
    }

    if (nextNestedId !== undefined) {
      if (nextNestedId !== null) {
        await this.assertNestedTargetOk(storeId, menuItemId, nextNestedId);
      }
    }

    return this.prisma.menuModifierOption.update({
      where: { id: optionId },
      data: {
        name: dto.name,
        priceDelta:
          dto.priceDelta !== undefined
            ? new Prisma.Decimal(dto.priceDelta)
            : undefined,
        sortOrder: dto.sortOrder,
        nestedMenuItemId:
          nextNestedId === undefined ? undefined : nextNestedId,
      },
    });
  }

  async deleteModifierOption(
    storeId: string,
    menuItemId: string,
    groupId: string,
    optionId: string,
    userId: string,
    roles: UserRole[],
  ) {
    await this.stores.assertStoreWriteAccess(storeId, userId, roles);
    const option = await this.prisma.menuModifierOption.findFirst({
      where: {
        id: optionId,
        groupId,
        group: { menuItemId, menuItem: { storeId } },
      },
    });
    if (!option) {
      throw new NotFoundException('Modifier option not found');
    }
    await this.prisma.menuModifierOption.delete({ where: { id: optionId } });
    return { deleted: true };
  }

  private async assertNestedTargetOk(
    storeId: string,
    ownerMenuItemId: string,
    nestedMenuItemId: string,
  ) {
    if (nestedMenuItemId === ownerMenuItemId) {
      throw new BadRequestException('Um item não pode referenciar a si mesmo');
    }
    const nested = await this.prisma.menuItem.findFirst({
      where: { id: nestedMenuItemId, storeId },
    });
    if (!nested) {
      throw new BadRequestException('Sub-item não encontrado nesta loja');
    }
    const cycle = await this.menuItemCanReachItem(
      nestedMenuItemId,
      ownerMenuItemId,
    );
    if (cycle) {
      throw new BadRequestException(
        'Referência circular entre itens (sub-montagem inválida)',
      );
    }
  }

  private async menuItemCanReachItem(
    fromId: string,
    targetId: string,
  ): Promise<boolean> {
    const stack = [fromId];
    const seen = new Set<string>();
    while (stack.length) {
      const cur = stack.pop()!;
      if (cur === targetId) {
        return true;
      }
      if (seen.has(cur)) {
        continue;
      }
      seen.add(cur);
      const children = await this.prisma.menuModifierOption.findMany({
        where: {
          nestedMenuItemId: { not: null },
          group: { menuItemId: cur },
        },
        select: { nestedMenuItemId: true },
      });
      for (const c of children) {
        if (c.nestedMenuItemId) {
          stack.push(c.nestedMenuItemId);
        }
      }
    }
    return false;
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
