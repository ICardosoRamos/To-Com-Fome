import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CheckoutCartDto } from './dto/checkout-cart.dto';
import { UpsertCartItemDto } from './dto/upsert-cart-item.dto';
import { CartService } from './cart.service';

@ApiTags('Cart')
@ApiBearerAuth('access-token')
@Controller('cart')
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get('mine')
  getMine(@CurrentUser() user: Express.User) {
    return this.cart.getMine(user.id, user.role);
  }

  @Put('items')
  @ApiBody({ type: UpsertCartItemDto })
  upsertItem(@CurrentUser() user: Express.User, @Body() dto: UpsertCartItemDto) {
    return this.cart.upsertItem(user.id, user.role, dto);
  }

  @Delete('items/:menuItemId')
  @ApiParam({
    name: 'menuItemId',
    type: String,
    format: 'uuid',
    description: 'ID do item do cardapio',
  })
  removeItem(
    @CurrentUser() user: Express.User,
    @Param('menuItemId', new ParseUUIDPipe()) menuItemId: string,
  ) {
    return this.cart.removeItem(user.id, user.role, menuItemId);
  }

  @Delete('mine')
  clearMine(@CurrentUser() user: Express.User) {
    return this.cart.clearMine(user.id, user.role);
  }

  @Post('checkout')
  @ApiBody({ type: CheckoutCartDto })
  checkout(@CurrentUser() user: Express.User, @Body() dto: CheckoutCartDto) {
    return this.cart.checkout(user.id, user.role, dto);
  }
}
