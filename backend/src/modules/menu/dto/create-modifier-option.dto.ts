import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateModifierOptionDto {
  @ApiProperty({ example: 'Calabresa', minLength: 1, maxLength: 120 })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({
    description: 'Acréscimo sobre o preço da linha (pode ser negativo em casos raros)',
    default: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(-999_999.99)
  @Max(999_999.99)
  @Type(() => Number)
  priceDelta?: number;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(9999)
  @Type(() => Number)
  sortOrder?: number;

  @ApiPropertyOptional({
    description:
      'Item do cardápio usado como sub-montagem ao escolher esta opção (mesma loja)',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  nestedMenuItemId?: string;
}
