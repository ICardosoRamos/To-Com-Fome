import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { CreateStoreDto } from '../../stores/dto/create-store.dto';

/**
 * Cadastro de loja com confirmação de conta (fluxo público do portal).
 * O backend identifica o usuário pelo e-mail; a senha confirma identidade.
 */
export class RegisterStoreDto {
  @ApiProperty({ description: 'E-mail da conta já existente no sistema' })
  @IsEmail()
  email!: string;

  @ApiProperty({ description: 'Senha atual da conta (confirmação)' })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiProperty({
    description: 'Identificador do dispositivo (mesmo contrato do login)',
  })
  @IsString()
  @MinLength(8)
  deviceId!: string;

  @ApiPropertyOptional({
    description: 'Rótulo do dispositivo',
    example: 'Portal web — cadastro de loja',
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  deviceLabel?: string;

  @ApiProperty({ type: CreateStoreDto })
  @ValidateNested()
  @Type(() => CreateStoreDto)
  store!: CreateStoreDto;
}
