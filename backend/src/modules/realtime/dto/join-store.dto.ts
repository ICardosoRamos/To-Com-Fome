import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class JoinStoreDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  storeId!: string;
}
