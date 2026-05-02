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
    return this.cart.getMine(user.id, user.roles);
  }

  @Put('items')
  @ApiBody({ type: UpsertCartItemDto })
  upsertItem(@CurrentUser() user: Express.User, @Body() dto: UpsertCartItemDto) {
    return this.cart.upsertItem(user.id, user.roles, dto);
  }

  @Delete('items/:cartItemId')
  @ApiParam({
    name: 'cartItemId',
    type: String,
    format: 'uuid',
    description: 'ID da linha no carrinho',
  })
  removeItem(
    @CurrentUser() user: Express.User,
    @Param('cartItemId', new ParseUUIDPipe()) cartItemId: string,
  ) {
    return this.cart.removeItem(user.id, user.roles, cartItemId);
  }

  @Delete('mine')
  clearMine(@CurrentUser() user: Express.User) {
    return this.cart.clearMine(user.id, user.roles);
  }

  @Post('checkout')
  @ApiBody({ type: CheckoutCartDto })
  checkout(@CurrentUser() user: Express.User, @Body() dto: CheckoutCartDto) {
    return this.cart.checkout(user.id, user.roles, dto);
  }
}
