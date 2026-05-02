import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsUUID, Max, Min, ValidateNested } from 'class-validator';
import { MenuLineSelectionsDto } from '../../menu/dto/menu-line-selections.dto';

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

  @ApiPropertyOptional({
    description: 'Montagem do item (mesmo formato do pedido).',
    type: MenuLineSelectionsDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => MenuLineSelectionsDto)
  selections?: MenuLineSelectionsDto;
}
