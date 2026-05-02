import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { PaymentMethod } from '@prisma/client';
import { MenuLineSelectionsDto } from '../../menu/dto/menu-line-selections.dto';

export class CreateOrderItemDto {
  @ApiProperty({
    description: 'ID do item do cardápio',
    example: 'c0ffee00-0000-4000-8000-000000000011',
  })
  @IsUUID()
  menuItemId!: string;

  @ApiProperty({
    description: 'Quantidade',
    minimum: 1,
    maximum: 99,
    example: 2,
  })
  @IsInt()
  @Min(1)
  @Max(99)
  quantity!: number;

  @ApiPropertyOptional({
    description:
      'Montagem do item (grupos/opções e sub-itens). Omitir para item simples.',
    type: MenuLineSelectionsDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => MenuLineSelectionsDto)
  selections?: MenuLineSelectionsDto;
}

export class CreateOrderDto {
  @ApiProperty({
    description: 'ID da loja',
    example: 'c0ffee00-0000-4000-8000-000000000001',
  })
  @IsUUID()
  storeId!: string;

  @ApiProperty({
    description: 'Itens do pedido',
    type: CreateOrderItemDto,
    isArray: true,
    minItems: 1,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items!: CreateOrderItemDto[];

  @ApiProperty({
    description: 'Endereço de entrega',
    minLength: 8,
    maxLength: 500,
    example: 'Rua das Flores, 123 - Apto 45',
  })
  @IsString()
  @MinLength(8)
  @MaxLength(500)
  deliveryAddress!: string;

  @ApiPropertyOptional({
    description: 'Observações da entrega (opcional)',
    maxLength: 500,
    example: 'Entregar na portaria, ligar ao chegar.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  deliveryNotes?: string;

  @ApiProperty({
    description: 'Método de pagamento',
    enum: PaymentMethod,
    example: PaymentMethod.PIX,
  })
  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;
}
