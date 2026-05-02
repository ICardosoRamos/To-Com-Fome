import { ApiPropertyOptional } from '@nestjs/swagger';
import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateModifierOptionDto } from './create-modifier-option.dto';

export class UpdateModifierOptionDto extends PartialType(
  CreateModifierOptionDto,
) {
  @ApiPropertyOptional({
    description: 'Se true, remove o sub-item vinculado a esta opção',
  })
  @IsOptional()
  @IsBoolean()
  clearNested?: boolean;
}
