import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class ScanOrderDto {
  @ApiProperty({
    description: 'Token/QR escaneado gerado pela loja',
    minLength: 8,
    maxLength: 128,
    example: 'a1b2c3d4e5f60718293a4b5c6d7e8f90',
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  token!: string;
}
