import { UserRole } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({
    description: 'Email do usuário',
    example: 'loja@seed.tocomfome.local',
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
  @MaxLength(128)
  password!: string;

  @ApiPropertyOptional({
    description: 'Nome completo',
    maxLength: 120,
    example: 'Minha Loja SA',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  fullName?: string;

  @ApiPropertyOptional({
    description: 'Telefone (opcional)',
    maxLength: 32,
    example: '+55 11 99999-9999',
  })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  phone?: string;

  @ApiPropertyOptional({
    description: 'Papel do usuário. Se omitido, será CUSTOMER.',
    enum: [UserRole.CUSTOMER, UserRole.COURIER, UserRole.STORE_ADMIN],
    example: UserRole.CUSTOMER,
  })
  @IsOptional()
  @IsIn([UserRole.CUSTOMER, UserRole.COURIER, UserRole.STORE_ADMIN])
  role?: UserRole;
}
