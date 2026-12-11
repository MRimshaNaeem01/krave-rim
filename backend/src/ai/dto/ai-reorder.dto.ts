import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsMongoId, IsOptional } from 'class-validator';

export class AiReorderPreviewDto {
  @ApiProperty({ example: '6b1796bf0ca87c5bba9af969' })
  @IsMongoId()
  orderId: string;

  @ApiPropertyOptional({ type: [String], description: 'Only preview these menu item IDs from the order' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsMongoId({ each: true })
  itemIds?: string[];
}
