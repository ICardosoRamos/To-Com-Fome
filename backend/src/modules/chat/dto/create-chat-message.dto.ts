import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateChatMessageDto {
  @ApiProperty({
    description: 'Conteúdo da mensagem',
    minLength: 1,
    maxLength: 4000,
    example: 'A gente já está a caminho!',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(4000)
  body!: string;
}
