import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateMenuItemDto {
  @ApiPropertyOptional({
    description: 'ID da categoria (opcional).',
    example: 'c0ffee00-0000-4000-8000-000000000010',
    type: String,
  })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiProperty({
    description: 'Nome do item',
    minLength: 2,
    maxLength: 120,
    example: 'X-Bacon',
  })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({
    description: 'Descrição do item (opcional).',
    maxLength: 2000,
    example: 'Pão, bacon, queijo e molho especial.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiProperty({
    description: 'Preço do item',
    minimum: 0,
    maximum: 999999.99,
    example: 19.9,
  })
  @IsNumber()
  @Min(0)
  @Max(999_999.99)
  @Type(() => Number)
  price!: number;

  @ApiPropertyOptional({
    description: 'Disponibilidade (opcional).',
    default: true,
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @ApiPropertyOptional({
    description:
      'Se false, o item não aparece no cardápio listado ao cliente (útil para sub-itens / sabores).',
    default: true,
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  listedInMenu?: boolean;
}
