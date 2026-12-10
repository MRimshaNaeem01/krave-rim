import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/utils/roles.enum';
import { ApprovalStatus } from './schemas/restaurant.schema';
import { RestaurantsService } from './restaurants.service';

class CreateRestaurantDto {
  @ApiPropertyOptional() @IsString() name: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() address?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() cuisineTypes?: string[];
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) minimumOrderAmount?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(5) estimatedPreparationTime?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isOpen?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isTemporarilyPaused?: boolean;
}

class UpdateRestaurantDto {
  @ApiPropertyOptional() @IsOptional() @IsString() name?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() address?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() logo?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() coverImage?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() cuisineTypes?: string[];
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) minimumOrderAmount?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(5) estimatedPreparationTime?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isOpen?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isTemporarilyPaused?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() deliveryAvailability?: boolean;
}

class AdminUpdateRestaurantDto extends UpdateRestaurantDto {
  @ApiPropertyOptional({ enum: ApprovalStatus }) @IsOptional() @IsEnum(ApprovalStatus) approvalStatus?: ApprovalStatus;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) commissionPercentage?: number;
}

@ApiTags('Restaurants')
@Controller()
export class RestaurantsController {
  constructor(private readonly restaurantsService: RestaurantsService) {}

  @Public()
  @Get('restaurants')
  @ApiOperation({ summary: 'List approved restaurants (public)' })
  async list(@Query() query: any) {
    const result = await this.restaurantsService.findPublic(query);
    return { message: 'Restaurants fetched', data: result.items, meta: result.meta };
  }

  @Public()
  @Get('restaurants/:slug')
  @ApiOperation({ summary: 'Get restaurant details by slug (public)' })
  async getBySlug(@Param('slug') slug: string) {
    const data = await this.restaurantsService.findPublicBySlug(slug);
    return { message: 'Restaurant fetched', data };
  }

  @Post('restaurants')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.RESTAURANT)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create restaurant profile (restaurant owner)' })
  async create(@CurrentUser('userId') userId: string, @Body() dto: CreateRestaurantDto) {
    const data = await this.restaurantsService.createForOwner(userId, dto);
    return { message: 'Restaurant profile created', data };
  }

  @Get('restaurants/me/profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.RESTAURANT)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get my restaurant profile' })
  async mine(@CurrentUser('userId') userId: string) {
    const data = await this.restaurantsService.findByOwner(userId);
    return { message: 'Restaurant profile fetched', data };
  }

  @Patch('restaurants/me/profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.RESTAURANT)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update my restaurant profile' })
  async updateMine(@CurrentUser('userId') userId: string, @Body() dto: UpdateRestaurantDto) {
    const data = await this.restaurantsService.updateByOwner(userId, dto);
    return { message: 'Restaurant profile updated', data };
  }

  @Get('admin/restaurants')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'List all restaurants (admin)' })
  async adminList(@Query() query: any) {
    const result = await this.restaurantsService.adminList(query);
    return { message: 'Restaurants fetched', data: result.items, meta: result.meta };
  }

  @Patch('admin/restaurants/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update restaurant / approval / commission (admin)' })
  async adminUpdate(@Param('id') id: string, @Body() dto: AdminUpdateRestaurantDto) {
    const data = await this.restaurantsService.adminUpdate(id, dto);
    return { message: 'Restaurant updated', data };
  }
}
