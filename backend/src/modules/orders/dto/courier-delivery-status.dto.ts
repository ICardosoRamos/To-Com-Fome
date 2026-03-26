import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { OrderStatus } from '@prisma/client';

const COURIER_SETTABLE: OrderStatus[] = [
  OrderStatus.PICKED_UP,
  OrderStatus.DELIVERING,
  OrderStatus.DELIVERED,
];

export class CourierDeliveryStatusDto {
  @ApiProperty({
    description: 'Novo estado da entrega (courier)',
    enum: COURIER_SETTABLE,
    example: OrderStatus.DELIVERING,
  })
  @IsIn(COURIER_SETTABLE)
  status!: OrderStatus;
}
