import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiParam, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CreateCategoryDto } from './dto/create-category.dto';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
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
    return this.menu.createCategory(storeId, user.id, user.role, dto);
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
      user.role,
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
    return this.menu.deleteCategory(storeId, categoryId, user.id, user.role);
  }

  @Get('menu-items')
  @ApiParam({
    name: 'storeId',
    type: String,
    format: 'uuid',
    description: 'ID da loja',
  })
  listItems(@Param('storeId', new ParseUUIDPipe()) storeId: string) {
    return this.menu.listItems(storeId);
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
    return this.menu.createItem(storeId, user.id, user.role, dto);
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
    return this.menu.updateItem(storeId, itemId, user.id, user.role, dto);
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
    return this.menu.deleteItem(storeId, itemId, user.id, user.role);
  }
}
