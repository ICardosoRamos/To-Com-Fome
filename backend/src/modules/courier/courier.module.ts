import { Module } from '@nestjs/common';
import { OrdersModule } from '../orders/orders.module';
import { CourierController } from './courier.controller';
import { CourierSessionsController } from './courier-sessions.controller';
import { CourierSessionsService } from './courier-sessions.service';

@Module({
  imports: [OrdersModule],
  controllers: [CourierSessionsController, CourierController],
  providers: [CourierSessionsService],
})
export class CourierModule {}
