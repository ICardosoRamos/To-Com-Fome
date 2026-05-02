import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsOptional, IsUUID, ValidateNested } from 'class-validator';

/**
 * Ordem: seleções → grupos → opções (nested volta às seleções).
 * Tipos no Swagger usam `type: () => ...` para evitar TDZ com classes circulares.
 */
export class MenuLineSelectionsDto {
  @ApiProperty({ isArray: true, type: () => MenuLineSelectionGroupDto })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MenuLineSelectionGroupDto)
  groups!: MenuLineSelectionGroupDto[];
}

export class MenuLineSelectionGroupDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  groupId!: string;

  @ApiProperty({ isArray: true, type: () => SelectedMenuOptionDto })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SelectedMenuOptionDto)
  selected!: SelectedMenuOptionDto[];
}

export class SelectedMenuOptionDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  optionId!: string;

  @ApiPropertyOptional({ type: () => MenuLineSelectionsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => MenuLineSelectionsDto)
  nested?: MenuLineSelectionsDto;
}
