import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNumber, IsOptional, IsString, Length, Max, Min } from 'class-validator';
import { AI_LANGUAGES, AI_MEAL_TYPES } from './ai-chat.dto';

export class AiFoodSearchDto {
  @ApiProperty({ example: 'Mujhe 500 rupay tak spicy chicken dikhao', maxLength: 500 })
  @IsString()
  @Length(1, 500)
  query: string;

  @ApiPropertyOptional({ example: 700, minimum: 30, maximum: 100000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(30)
  @Max(100000)
  budget?: number;

  @ApiPropertyOptional({ example: 'Burgers', description: 'Optional category override' })
  @IsOptional()
  @IsString()
  @Length(1, 60)
  category?: string;

  @ApiPropertyOptional({ example: 'Fast Food' })
  @IsOptional()
  @IsString()
  @Length(1, 60)
  cuisine?: string;

  @ApiPropertyOptional({ enum: AI_MEAL_TYPES, default: 'any' })
  @IsOptional()
  @IsIn(AI_MEAL_TYPES)
  mealType?: (typeof AI_MEAL_TYPES)[number];

  @ApiPropertyOptional({ enum: AI_LANGUAGES, description: 'Optional reply language override' })
  @IsOptional()
  @IsIn(AI_LANGUAGES)
  language?: (typeof AI_LANGUAGES)[number];

  @ApiPropertyOptional({ default: 12, minimum: 1, maximum: 24 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(24)
  limit?: number;
}
