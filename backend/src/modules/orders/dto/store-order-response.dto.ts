import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class StoreOrderResponseDto {
  @ApiProperty({ enum: ['accept', 'reject'], example: 'accept' })
  @IsIn(['accept', 'reject'])
  decision!: 'accept' | 'reject';
}
