import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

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
}
