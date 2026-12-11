import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';

export const AI_LANGUAGES = ['en', 'ur', 'roman-ur'] as const;
export const AI_MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack', 'any'] as const;

export class AiChatDto {
  @ApiProperty({ example: 'Find me a burger under Rs. 700', maxLength: 500 })
  @IsString()
  @Length(1, 500)
  message: string;

  @ApiPropertyOptional({ enum: ['auto', ...AI_LANGUAGES], default: 'auto', description: 'auto detects English, Urdu or Roman Urdu' })
  @IsOptional()
  @IsIn(['auto', ...AI_LANGUAGES])
  language?: 'auto' | (typeof AI_LANGUAGES)[number];
}
