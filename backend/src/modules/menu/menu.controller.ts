import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CreateCategoryDto } from './dto/create-category.dto';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { CreateModifierGroupDto } from './dto/create-modifier-group.dto';
import { CreateModifierOptionDto } from './dto/create-modifier-option.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import { UpdateModifierGroupDto } from './dto/update-modifier-group.dto';
import { UpdateModifierOptionDto } from './dto/update-modifier-option.dto';
import { MenuService } from './menu.service';

@ApiTags('Menu')
@ApiBearerAuth('access-token')
@Controller('stores/:storeId')
export class MenuController {
  constructor(private readonly menu: MenuService) {}

  @Get('categories')
  @ApiParam({
    name: 'storeId',
    type: String,
    format: 'uuid',
    description: 'ID da loja',
  })
  listCategories(@Param('storeId', new ParseUUIDPipe()) storeId: string) {
    return this.menu.listCategories(storeId);
  }

  @Post('categories')
  @ApiParam({
    name: 'storeId',
    type: String,
    format: 'uuid',
    description: 'ID da loja',
  })
  @ApiBody({ type: CreateCategoryDto })
  createCategory(
    @Param('storeId', new ParseUUIDPipe()) storeId: string,
    @CurrentUser() user: Express.User,
    @Body() dto: CreateCategoryDto,
  ) {
    return this.menu.createCategory(storeId, user.id, user.roles, dto);
  }

  @Patch('categories/:categoryId')
  @ApiParam({
    name: 'storeId',
    type: String,
    format: 'uuid',
    description: 'ID da loja',
  })
  @ApiParam({
    name: 'categoryId',
    type: String,
    format: 'uuid',
    description: 'ID da categoria',
  })
  @ApiBody({ type: UpdateCategoryDto })
  updateCategory(
    @Param('storeId', new ParseUUIDPipe()) storeId: string,
    @Param('categoryId', new ParseUUIDPipe()) categoryId: string,
    @CurrentUser() user: Express.User,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.menu.updateCategory(
      storeId,
      categoryId,
      user.id,
      user.roles,
      dto,
    );
  }

  @Delete('categories/:categoryId')
  @ApiParam({
    name: 'storeId',
    type: String,
    format: 'uuid',
    description: 'ID da loja',
  })
  @ApiParam({
    name: 'categoryId',
    type: String,
    format: 'uuid',
    description: 'ID da categoria',
  })
  deleteCategory(
    @Param('storeId', new ParseUUIDPipe()) storeId: string,
    @Param('categoryId', new ParseUUIDPipe()) categoryId: string,
    @CurrentUser() user: Express.User,
  ) {
    return this.menu.deleteCategory(storeId, categoryId, user.id, user.roles);
  }

  @Get('menu-items')
  @ApiParam({
    name: 'storeId',
    type: String,
    format: 'uuid',
    description: 'ID da loja',
  })
  @ApiQuery({
    name: 'listedOnly',
    required: false,
    description:
      'Se `true`, retorna apenas itens com listedInMenu=true (vitrine). Omitir ou false = todos.',
    schema: { type: 'string', enum: ['true', 'false'] },
  })
  listItems(
    @Param('storeId', new ParseUUIDPipe()) storeId: string,
    @Query('listedOnly') listedOnly?: string,
  ) {
    return this.menu.listItems(storeId, listedOnly === 'true');
  }

  @Post('menu-items')
  @ApiParam({
    name: 'storeId',
    type: String,
    format: 'uuid',
    description: 'ID da loja',
  })
  @ApiBody({ type: CreateMenuItemDto })
  createItem(
    @Param('storeId', new ParseUUIDPipe()) storeId: string,
    @CurrentUser() user: Express.User,
    @Body() dto: CreateMenuItemDto,
  ) {
    return this.menu.createItem(storeId, user.id, user.roles, dto);
  }

  @Patch('menu-items/:itemId')
  @ApiParam({
    name: 'storeId',
    type: String,
    format: 'uuid',
    description: 'ID da loja',
  })
  @ApiParam({
    name: 'itemId',
    type: String,
    format: 'uuid',
    description: 'ID do item',
  })
  @ApiBody({ type: UpdateMenuItemDto })
  updateItem(
    @Param('storeId', new ParseUUIDPipe()) storeId: string,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
    @CurrentUser() user: Express.User,
    @Body() dto: UpdateMenuItemDto,
  ) {
    return this.menu.updateItem(storeId, itemId, user.id, user.roles, dto);
  }

  @Delete('menu-items/:itemId')
  @ApiParam({
    name: 'storeId',
    type: String,
    format: 'uuid',
    description: 'ID da loja',
  })
  @ApiParam({
    name: 'itemId',
    type: String,
    format: 'uuid',
    description: 'ID do item',
  })
  deleteItem(
    @Param('storeId', new ParseUUIDPipe()) storeId: string,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
    @CurrentUser() user: Express.User,
  ) {
    return this.menu.deleteItem(storeId, itemId, user.id, user.roles);
  }

  @Post('menu-items/:itemId/modifier-groups')
  @ApiParam({ name: 'itemId', format: 'uuid', description: 'ID do item' })
  @ApiBody({ type: CreateModifierGroupDto })
  createModifierGroup(
    @Param('storeId', new ParseUUIDPipe()) storeId: string,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
    @CurrentUser() user: Express.User,
    @Body() dto: CreateModifierGroupDto,
  ) {
    return this.menu.createModifierGroup(
      storeId,
      itemId,
      user.id,
      user.roles,
      dto,
    );
  }

  @Patch('menu-items/:itemId/modifier-groups/:groupId')
  @ApiParam({ name: 'itemId', format: 'uuid' })
  @ApiParam({ name: 'groupId', format: 'uuid' })
  @ApiBody({ type: UpdateModifierGroupDto })
  updateModifierGroup(
    @Param('storeId', new ParseUUIDPipe()) storeId: string,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
    @CurrentUser() user: Express.User,
    @Body() dto: UpdateModifierGroupDto,
  ) {
    return this.menu.updateModifierGroup(
      storeId,
      itemId,
      groupId,
      user.id,
      user.roles,
      dto,
    );
  }

  @Delete('menu-items/:itemId/modifier-groups/:groupId')
  @ApiParam({ name: 'itemId', format: 'uuid' })
  @ApiParam({ name: 'groupId', format: 'uuid' })
  deleteModifierGroup(
    @Param('storeId', new ParseUUIDPipe()) storeId: string,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
    @CurrentUser() user: Express.User,
  ) {
    return this.menu.deleteModifierGroup(
      storeId,
      itemId,
      groupId,
      user.id,
      user.roles,
    );
  }

  @Post('menu-items/:itemId/modifier-groups/:groupId/options')
  @ApiParam({ name: 'itemId', format: 'uuid' })
  @ApiParam({ name: 'groupId', format: 'uuid' })
  @ApiBody({ type: CreateModifierOptionDto })
  createModifierOption(
    @Param('storeId', new ParseUUIDPipe()) storeId: string,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
    @CurrentUser() user: Express.User,
    @Body() dto: CreateModifierOptionDto,
  ) {
    return this.menu.createModifierOption(
      storeId,
      itemId,
      groupId,
      user.id,
      user.roles,
      dto,
    );
  }

  @Patch('menu-items/:itemId/modifier-groups/:groupId/options/:optionId')
  @ApiParam({ name: 'itemId', format: 'uuid' })
  @ApiParam({ name: 'groupId', format: 'uuid' })
  @ApiParam({ name: 'optionId', format: 'uuid' })
  @ApiBody({ type: UpdateModifierOptionDto })
  updateModifierOption(
    @Param('storeId', new ParseUUIDPipe()) storeId: string,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
    @Param('optionId', new ParseUUIDPipe()) optionId: string,
    @CurrentUser() user: Express.User,
    @Body() dto: UpdateModifierOptionDto,
  ) {
    return this.menu.updateModifierOption(
      storeId,
      itemId,
      groupId,
      optionId,
      user.id,
      user.roles,
      dto,
    );
  }

  @Delete('menu-items/:itemId/modifier-groups/:groupId/options/:optionId')
  @ApiParam({ name: 'itemId', format: 'uuid' })
  @ApiParam({ name: 'groupId', format: 'uuid' })
  @ApiParam({ name: 'optionId', format: 'uuid' })
  deleteModifierOption(
    @Param('storeId', new ParseUUIDPipe()) storeId: string,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
    @Param('optionId', new ParseUUIDPipe()) optionId: string,
    @CurrentUser() user: Express.User,
  ) {
    return this.menu.deleteModifierOption(
      storeId,
      itemId,
      groupId,
      optionId,
      user.id,
      user.roles,
    );
  }
}
