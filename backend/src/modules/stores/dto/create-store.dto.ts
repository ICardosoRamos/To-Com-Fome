import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateStoreDto {
  @ApiProperty({
    description: 'Nome da loja',
    minLength: 2,
    maxLength: 120,
    example: 'Minha Loja SA',
  })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({
    description: 'Slug único da loja (opcional; se omitido o backend gera).',
    maxLength: 64,
    example: 'minha-loja-sa',
  })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  slug?: string;

  @ApiPropertyOptional({
    description: 'Descrição da loja (opcional).',
    maxLength: 2000,
    example: 'Entregas rápidas e promoções da semana.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({
    description: 'Ativar/desativar loja.',
    default: true,
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Endereço (linha 1).',
    maxLength: 200,
    example: 'Rua das Flores, 123',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  addressLine1?: string;

  @ApiPropertyOptional({
    description: 'Cidade.',
    maxLength: 120,
    example: 'São Paulo',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  city?: string;

  @ApiPropertyOptional({
    description: 'Estado.',
    maxLength: 60,
    example: 'SP',
  })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  state?: string;

  @ApiPropertyOptional({
    description: 'CEP.',
    maxLength: 20,
    example: '01001-000',
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  postalCode?: string;
}
