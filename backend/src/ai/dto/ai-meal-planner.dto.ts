import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsNumber, IsOptional, IsString, Length, Max, Min } from 'class-validator';
import { AI_LANGUAGES, AI_MEAL_TYPES } from './ai-chat.dto';

/** Treat blank optional text fields as "not provided" so forms can submit empty inputs. */
const BlankToUndefined = () =>
  Transform(({ value }) => (typeof value === 'string' && value.trim() === '' ? undefined : value));

export class AiMealPlannerDto {
  @ApiProperty({ example: 1500, minimum: 100, maximum: 100000, description: 'Total budget in PKR including delivery' })
  @Type(() => Number)
  @IsNumber()
  @Min(100)
  @Max(100000)
  budget: number;

  @ApiProperty({ example: 2, minimum: 1, maximum: 20 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  people: number;

  @ApiPropertyOptional({ enum: AI_MEAL_TYPES, default: 'dinner' })
  @IsOptional()
  @IsIn(AI_MEAL_TYPES)
  mealType?: (typeof AI_MEAL_TYPES)[number];

  @ApiPropertyOptional({ example: 'chicken', description: 'Free-text preference; only used for menu-name filtering' })
  @IsOptional()
  @IsString()
  @Length(1, 80)
  @BlankToUndefined()
  preference?: string;

  @ApiPropertyOptional({ example: 'Pakistani' })
  @IsOptional()
  @IsString()
  @Length(1, 60)
  @BlankToUndefined()
  cuisine?: string;

  @ApiPropertyOptional({ example: 'WELCOME100' })
  @IsOptional()
  @IsString()
  @Length(2, 40)
  @BlankToUndefined()
  couponCode?: string;

  @ApiPropertyOptional({ enum: AI_LANGUAGES, default: 'en' })
  @IsOptional()
  @IsIn(AI_LANGUAGES)
  language?: (typeof AI_LANGUAGES)[number];
}
