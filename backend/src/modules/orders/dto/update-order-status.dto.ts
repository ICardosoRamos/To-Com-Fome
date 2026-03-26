import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { OrderStatus } from '@prisma/client';

/** Estados que a loja pode definir explicitamente na API (MVP). */
const STORE_SETTABLE: OrderStatus[] = [
  OrderStatus.PREPARING,
  OrderStatus.READY,
];

export class UpdateOrderStatusDto {
  @ApiProperty({
    description: 'Novo estado do pedido (apenas PREPARING/READY no MVP)',
    enum: STORE_SETTABLE,
    example: OrderStatus.PREPARING,
  })
  @IsIn(STORE_SETTABLE)
  status!: OrderStatus;
}
