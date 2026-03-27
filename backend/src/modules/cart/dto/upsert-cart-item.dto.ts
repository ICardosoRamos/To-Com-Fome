import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsUUID, Max, Min } from 'class-validator';

export class UpsertCartItemDto {
  @ApiProperty({
    description: 'ID do item do cardapio',
    example: 'c0ffee00-0000-4000-8000-000000000011',
  })
  @IsUUID()
  menuItemId!: string;

  @ApiProperty({
    description: 'Quantidade desejada no carrinho',
    minimum: 1,
    maximum: 99,
    example: 2,
  })
  @IsInt()
  @Min(1)
  @Max(99)
  quantity!: number;
}
