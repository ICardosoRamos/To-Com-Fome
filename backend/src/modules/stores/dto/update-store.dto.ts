import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, Max, Min } from 'class-validator';
import { CreateStoreDto } from './create-store.dto';

export class UpdateStoreDto extends PartialType(CreateStoreDto) {
  @ApiPropertyOptional({
    description: 'Taxa de entrega da loja',
    minimum: 0,
    maximum: 999999.99,
    example: 5.5,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(999_999.99)
  @Type(() => Number)
  deliveryFee?: number;

  @ApiPropertyOptional({
    description: 'Pedido mínimo para entrega',
    minimum: 0,
    maximum: 999999.99,
    example: 20,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(999_999.99)
  @Type(() => Number)
  minimumOrder?: number;
}
