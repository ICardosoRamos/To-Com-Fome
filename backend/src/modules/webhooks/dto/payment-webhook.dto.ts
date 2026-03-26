import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class PaymentWebhookDto {
  @ApiProperty({
    description: 'ID do evento do provedor (idempotência)',
    minLength: 4,
    maxLength: 128,
    example: 'evt_mock_123',
  })
  @IsString()
  @MinLength(4)
  @MaxLength(128)
  eventId!: string;

  @ApiProperty({
    description: 'ID do pedido no seu sistema',
    example: 'c0ffee00-0000-4000-8000-000000000001',
  })
  @IsUUID()
  orderId!: string;

  @ApiProperty({
    description: 'Status do pagamento',
    enum: ['paid', 'failed', 'refunded'],
    example: 'paid',
  })
  @IsIn(['paid', 'failed', 'refunded'])
  status!: 'paid' | 'failed' | 'refunded';

  @ApiPropertyOptional({
    description: 'Referência do pagamento no provedor (opcional)',
    maxLength: 128,
    example: 'mock_payment_ref_999',
  })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  providerReference?: string;
}
