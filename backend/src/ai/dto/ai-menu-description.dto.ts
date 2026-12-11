import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsMongoId, IsOptional, IsString, Length } from 'class-validator';
import { AI_LANGUAGES } from './ai-chat.dto';

export class AiMenuDescriptionDto {
  @ApiProperty({ example: '6b1796bf0ca87c5bba9af969' })
  @IsMongoId()
  menuItemId: string;

  @ApiProperty({ enum: AI_LANGUAGES, example: 'en' })
  @IsIn(AI_LANGUAGES)
  language: (typeof AI_LANGUAGES)[number];

  @ApiPropertyOptional({
    example: 'Cooked in our signature tomato masala. Spice level can be adjusted on request.',
    maxLength: 500,
    description: 'Owner-supplied facts only. The AI will not add ingredients, allergens or nutrition claims.',
  })
  @IsOptional()
  @IsString()
  @Length(1, 500)
  details?: string;
}

export class AiApplyMenuDescriptionDto {
  @ApiProperty({ example: '6b1796bf0ca87c5bba9af969' })
  @IsMongoId()
  menuItemId: string;

  @ApiProperty({ example: 'Chicken Karahi — a signature karahi from Spice Garden.', maxLength: 1000 })
  @IsString()
  @Length(5, 1000)
  description: string;
}
