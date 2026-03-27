import { PaymentMethod } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CheckoutCartDto {
  @ApiProperty({
    description: 'Endereco de entrega',
    minLength: 8,
    maxLength: 500,
    example: 'Rua das Flores, 123 - Apto 45',
  })
  @IsString()
  @MinLength(8)
  @MaxLength(500)
  deliveryAddress!: string;

  @ApiPropertyOptional({
    description: 'Observacoes da entrega',
    maxLength: 500,
    example: 'Entregar na portaria',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  deliveryNotes?: string;

  @ApiProperty({
    description: 'Metodo de pagamento',
    enum: PaymentMethod,
    example: PaymentMethod.PIX,
  })
  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;
}
