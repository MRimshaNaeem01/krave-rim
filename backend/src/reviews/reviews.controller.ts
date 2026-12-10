import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsInt, IsMongoId, IsOptional, IsString, Max, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/utils/roles.enum';
import { ReviewsService } from './reviews.service';

class CreateReviewDto {
  @ApiPropertyOptional() @IsMongoId() orderId: string;
  @ApiPropertyOptional() @IsInt() @Min(1) @Max(5) rating: number;
  @ApiPropertyOptional() @IsOptional() @IsString() comment?: string;
}

@ApiTags('Reviews')
@Controller()
export class ReviewsController {
  constructor(private readonly service: ReviewsService) {}

  @Public()
  @Get('restaurants/:restaurantId/reviews')
  @ApiOperation({ summary: 'List restaurant reviews (public)' })
  async list(@Param('restaurantId') restaurantId: string) { return { message: 'Reviews fetched', data: await this.service.listByRestaurant(restaurantId) }; }

  @Get('reviews/mine')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CUSTOMER)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'List my reviews' })
  async mine(@CurrentUser('userId') userId: string) { return { message: 'Reviews fetched', data: await this.service.listMine(userId) }; }

  @Post('reviews')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CUSTOMER)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Submit review for a delivered order' })
  async create(@CurrentUser('userId') userId: string, @Body() dto: CreateReviewDto) { return { message: 'Review submitted', data: await this.service.create(userId, dto) }; }
}
