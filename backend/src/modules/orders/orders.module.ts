import { Module } from '@nestjs/common';
import { MenuModule } from '../menu/menu.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { StoresModule } from '../stores/stores.module';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

@Module({
  imports: [StoresModule, MenuModule, RealtimeModule],
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
