import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/utils/roles.enum';
import { DiscountType } from './schemas/coupon.schema';
import { CouponsService } from './coupons.service';

class CouponDto {
  @ApiPropertyOptional() @IsString() code: string;
  @ApiPropertyOptional({ enum: DiscountType }) @IsEnum(DiscountType) discountType: DiscountType;
  @ApiPropertyOptional() @IsNumber() @Min(0) discountValue: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) minimumOrderAmount?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) maximumDiscount?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(1) usageLimit?: number;
  @ApiPropertyOptional() @IsDateString() startDate: string;
  @ApiPropertyOptional() @IsDateString() expiryDate: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}

@ApiTags('Coupons')
@Controller()
export class CouponsController {
  constructor(private readonly service: CouponsService) {}

  @Public()
  @Get('coupons/validate')
  @ApiOperation({ summary: 'Validate a coupon code for a subtotal' })
  async validate(@Query('code') code: string, @Query('subtotal') subtotal: string) {
    return { message: 'Coupon valid', data: await this.service.validate(code, Number(subtotal || 0)) };
  }

  @Get('admin/coupons')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'List coupons (admin)' })
  async list() { return { message: 'Coupons fetched', data: await this.service.list() }; }

  @Post('admin/coupons')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create coupon (admin)' })
  async create(@Body() dto: CouponDto) { return { message: 'Coupon created', data: await this.service.create(dto) }; }

  @Patch('admin/coupons/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update coupon (admin)' })
  async update(@Param('id') id: string, @Body() dto: Partial<CouponDto>) { return { message: 'Coupon updated', data: await this.service.update(id, dto) }; }

  @Delete('admin/coupons/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete coupon (admin)' })
  async remove(@Param('id') id: string) { return { message: 'Coupon deleted', data: await this.service.remove(id) }; }
}
