import { Module } from '@nestjs/common';
import { StoresModule } from '../stores/stores.module';
import { MenuController } from './menu.controller';
import { MenuSelectionsService } from './menu-selections.service';
import { MenuService } from './menu.service';

@Module({
  imports: [StoresModule],
  controllers: [MenuController],
  providers: [MenuService, MenuSelectionsService],
  exports: [MenuService, MenuSelectionsService],
})
export class MenuModule {}
