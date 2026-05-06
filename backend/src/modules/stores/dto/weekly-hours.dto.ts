import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class DaySlotDto {
  @ApiProperty({ example: '09:00' })
  @Matches(/^\d{2}:\d{2}$/)
  open!: string;

  @ApiProperty({ example: '22:00' })
  @Matches(/^\d{2}:\d{2}$/)
  close!: string;
}

export class WeeklyHoursDayDto {
  @ApiProperty({
    description: 'Luxon ISO weekday: 1 = segunda … 7 = domingo',
    minimum: 1,
    maximum: 7,
    example: 1,
  })
  @IsInt()
  @Min(1)
  @Max(7)
  weekday!: number;

  @ApiProperty({ type: [DaySlotDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => DaySlotDto)
  slots!: DaySlotDto[];
}
