import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/utils/roles.enum';
import { CategoriesService } from './categories.service';

class CategoryDto {
  @ApiPropertyOptional() @IsString() name: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() image?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) displayOrder?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}
class UpdateCategoryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() name?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() image?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) displayOrder?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}

@ApiTags('Categories')
@Controller()
export class CategoriesController {
  constructor(private readonly service: CategoriesService) {}

  @Public()
  @Get('restaurants/:restaurantId/categories')
  @ApiOperation({ summary: 'List active categories for a restaurant (public)' })
  async list(@Param('restaurantId') restaurantId: string) {
    return { message: 'Categories fetched', data: await this.service.listByRestaurant(restaurantId) };
  }

  @Get('categories/mine')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.RESTAURANT)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'List my restaurant categories' })
  async mine(@CurrentUser('userId') userId: string) {
    return { message: 'Categories fetched', data: await this.service.listMine(userId) };
  }

  @Post('categories')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.RESTAURANT)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create category' })
  async create(@CurrentUser('userId') userId: string, @Body() dto: CategoryDto) {
    return { message: 'Category created', data: await this.service.create(userId, dto) };
  }

  @Patch('categories/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.RESTAURANT)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update category' })
  async update(@CurrentUser('userId') userId: string, @Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return { message: 'Category updated', data: await this.service.update(userId, id, dto) };
  }

  @Delete('categories/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.RESTAURANT)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Deactivate category' })
  async remove(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return { message: 'Category deactivated', data: await this.service.remove(userId, id) };
  }
}
