import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    description: 'Email do usuário',
    example: 'cliente@seed.tocomfome.local',
  })
  @IsEmail()
  email!: string;

  @ApiProperty({
    description: 'Senha do usuário',
    minLength: 8,
    example: 'SenhaInicial123!',
  })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiProperty({
    description: 'Identificador unico do dispositivo do app',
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
