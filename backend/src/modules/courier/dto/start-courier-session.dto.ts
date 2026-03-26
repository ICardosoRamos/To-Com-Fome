import { ApiProperty } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsISO8601, IsUUID } from 'class-validator';

export class StartCourierSessionDto {
  @ApiProperty({
    description: 'IDs das lojas permitidas na sessão',
    isArray: true,
    type: String,
    example: [
      'c0ffee00-0000-4000-8000-000000000001',
      'c0ffee00-0000-4000-8000-000000000002',
    ],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('4', { each: true })
  storeIds!: string[];

  @ApiProperty({
    description: 'Data/hora de expiração da sessão (ISO 8601)',
    example: '2026-04-01T12:00:00.000Z',
  })
  @IsISO8601()
  endsAt!: string;
}
