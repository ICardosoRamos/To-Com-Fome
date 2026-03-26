import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class CancelOrderDto {
  @ApiProperty({
    description: 'Motivo do cancelamento',
    minLength: 3,
    maxLength: 500,
    example: 'Cliente solicitou cancelamento.',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;
}
