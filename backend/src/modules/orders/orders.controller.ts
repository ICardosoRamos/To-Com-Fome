import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiParam, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { CourierDeliveryStatusDto } from './dto/courier-delivery-status.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { StoreOrderResponseDto } from './dto/store-order-response.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrdersService } from './orders.service';

@ApiTags('Orders')
@ApiBearerAuth('access-token')
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get('mine')
  listMine(@CurrentUser() user: Express.User) {
    return this.orders.listMine(user.id);
  }

  @Get('store/:storeId')
  @ApiParam({
    name: 'storeId',
    type: String,
    format: 'uuid',
    description: 'ID da loja',
  })
  listForStore(
    @Param('storeId', new ParseUUIDPipe()) storeId: string,
    @CurrentUser() user: Express.User,
  ) {
    return this.orders.listForStore(storeId, user.id, user.roles);
  }

  @Post()
  @ApiBody({ type: CreateOrderDto })
  create(@CurrentUser() user: Express.User, @Body() dto: CreateOrderDto) {
    return this.orders.create(user.id, user.roles, dto);
  }

  @Get(':id')
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'ID do pedido',
  })
  getById(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: Express.User,
  ) {
    return this.orders.getById(id, user);
  }

  @Post(':id/store-response')
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'ID do pedido',
  })
  @ApiBody({ type: StoreOrderResponseDto })
  respondAsStore(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: Express.User,
    @Body() dto: StoreOrderResponseDto,
  ) {
    return this.orders.respondAsStore(id, user, dto.decision);
  }

  @Patch(':id/status')
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'ID do pedido',
  })
  @ApiBody({ type: UpdateOrderStatusDto })
  updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: Express.User,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.orders.updateStoreStatus(id, user, dto);
  }

  @Post(':id/cancel')
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'ID do pedido',
  })
  @ApiBody({ type: CancelOrderDto })
  cancel(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: Express.User,
    @Body() dto: CancelOrderDto,
  ) {
    return this.orders.cancelByStore(id, user, dto);
  }

  @Post(':id/assignment-token')
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'ID do pedido',
  })
  issueToken(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: Express.User,
  ) {
    return this.orders.issueAssignmentToken(id, user);
  }

  @Patch(':id/delivery')
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'ID do pedido',
  })
  @ApiBody({ type: CourierDeliveryStatusDto })
  updateDelivery(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: Express.User,
    @Body() dto: CourierDeliveryStatusDto,
  ) {
    return this.orders.updateCourierDeliveryStatus(
      id,
      user.id,
      user.roles,
      dto.status,
    );
  }
}
