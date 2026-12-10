import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsMongoId, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/utils/roles.enum';
import { MenuService } from './menu.service';

class MenuItemDto {
  @ApiPropertyOptional() @IsMongoId() categoryId: string;
  @ApiPropertyOptional() @IsString() name: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsNumber() @Min(0) price: number;
  @ApiPropertyOptional() @IsOptional() @IsString() image?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isAvailable?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) preparationTime?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isFeatured?: boolean;
}
class UpdateMenuItemDto {
  @ApiPropertyOptional() @IsOptional() @IsMongoId() categoryId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() name?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) price?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() image?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isAvailable?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) preparationTime?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isFeatured?: boolean;
}

@ApiTags('Menu')
@Controller()
export class MenuController {
  constructor(private readonly service: MenuService) {}

  @Public()
  @Get('restaurants/:restaurantId/menu')
  @ApiOperation({ summary: 'List public menu items for a restaurant' })
  async listByRestaurant(@Param('restaurantId') restaurantId: string, @Query('categoryId') categoryId?: string) {
    return { message: 'Menu fetched', data: await this.service.listByRestaurant(restaurantId, { categoryId, availableOnly: true }) };
  }

  @Get('menu/mine')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.RESTAURANT)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'List my restaurant menu items' })
  async mine(@CurrentUser('userId') userId: string) {
    return { message: 'Menu fetched', data: await this.service.listMine(userId) };
  }

  @Public()
  @Get('menu/:id')
  @ApiOperation({ summary: 'Get menu item details' })
  async get(@Param('id') id: string) {
    return { message: 'Menu item fetched', data: await this.service.getById(id) };
  }

  @Post('menu')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.RESTAURANT)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create menu item' })
  async create(@CurrentUser('userId') userId: string, @Body() dto: MenuItemDto) {
    return { message: 'Menu item created', data: await this.service.create(userId, dto) };
  }

  @Patch('menu/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.RESTAURANT)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update menu item' })
  async update(@CurrentUser('userId') userId: string, @Param('id') id: string, @Body() dto: UpdateMenuItemDto) {
    return { message: 'Menu item updated', data: await this.service.update(userId, id, dto) };
  }

  @Delete('menu/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.RESTAURANT)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Deactivate menu item' })
  async remove(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return { message: 'Menu item deactivated', data: await this.service.remove(userId, id) };
  }
}
