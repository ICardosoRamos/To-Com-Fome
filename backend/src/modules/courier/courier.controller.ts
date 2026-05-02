import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ScanOrderDto } from '../orders/dto/scan-order.dto';
import { OrdersService } from '../orders/orders.service';

@ApiTags('Courier')
@ApiBearerAuth('access-token')
@Controller('courier')
export class CourierController {
  constructor(private readonly orders: OrdersService) {}

  @Post('orders/scan')
  @ApiBody({ type: ScanOrderDto })
  scan(@CurrentUser() user: Express.User, @Body() dto: ScanOrderDto) {
    return this.orders.scan(user.id, user.roles, dto);
  }
}
