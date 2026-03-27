import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class LogoutDto {
  @ApiProperty({
    description: 'Identificador do dispositivo atual',
    example: 'ios:7d3f3e42-20d8-4c95-af4d-87fd6eb352f3',
  })
  @IsString()
  @MinLength(8)
  deviceId!: string;
}
