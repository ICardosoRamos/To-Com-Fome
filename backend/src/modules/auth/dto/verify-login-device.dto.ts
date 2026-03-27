import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Length, MinLength } from 'class-validator';

export class VerifyLoginDeviceDto {
  @ApiProperty({
    description: 'Email da conta',
    example: 'cliente@seed.tocomfome.local',
  })
  @IsEmail()
  email!: string;

  @ApiProperty({
    description: 'ID da verificacao retornado no /auth/login',
    example: 'c0ffee00-0000-4000-8000-000000000099',
  })
  @IsString()
  verificationId!: string;

  @ApiProperty({
    description: 'Codigo de 6 digitos enviado por email',
    example: '123456',
  })
  @IsString()
  @Length(6, 6)
  code!: string;

  @ApiProperty({
    description: 'Identificador unico do dispositivo',
    example: 'ios:7d3f3e42-20d8-4c95-af4d-87fd6eb352f3',
  })
  @IsString()
  @MinLength(8)
  deviceId!: string;

  @ApiPropertyOptional({
    description: 'Nome amigavel do dispositivo',
    example: 'iPhone 15 do Joao',
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  deviceLabel?: string;
}
