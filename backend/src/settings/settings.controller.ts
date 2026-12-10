import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/utils/roles.enum';
import { SettingsService } from './settings.service';

class UpdateSettingsDto {
  @ApiPropertyOptional() @IsOptional() @IsString() platformName?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) deliveryFee?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) defaultCommissionPercentage?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) minimumOrderAmount?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) freeDeliveryThreshold?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() supportPhone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() supportEmail?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() maintenanceMode?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) riderEarningPerDelivery?: number;
}
class ZoneDto {
  @ApiPropertyOptional() @IsString() name: string;
  @ApiPropertyOptional() @IsOptional() @IsString() city?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() areas?: string[];
  @ApiPropertyOptional() @IsNumber() @Min(0) deliveryFee: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}

@ApiTags('Settings')
@Controller()
export class SettingsController {
  constructor(private readonly service: SettingsService) {}

  @Public()
  @Get('settings/public')
  @ApiOperation({ summary: 'Get public platform settings' })
  async getPublic() {
    const s = await this.service.getSettings();
    return { message: 'Settings fetched', data: { platformName: s.platformName, deliveryFee: s.deliveryFee, minimumOrderAmount: s.minimumOrderAmount, freeDeliveryThreshold: s.freeDeliveryThreshold, supportPhone: s.supportPhone, supportEmail: s.supportEmail, maintenanceMode: s.maintenanceMode } };
  }

  @Public()
  @Get('settings/delivery-zones')
  @ApiOperation({ summary: 'List delivery zones (public)' })
  async zones() { return { message: 'Delivery zones fetched', data: await this.service.listZones() }; }

  @Get('admin/settings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get full platform settings (admin)' })
  async getAdmin() { return { message: 'Settings fetched', data: await this.service.getSettings() }; }

  @Patch('admin/settings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update platform settings (admin)' })
  async update(@Body() dto: UpdateSettingsDto) { return { message: 'Settings updated', data: await this.service.updateSettings(dto) }; }

  @Post('admin/delivery-zones')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create delivery zone (admin)' })
  async createZone(@Body() dto: ZoneDto) { return { message: 'Delivery zone created', data: await this.service.createZone(dto) }; }

  @Patch('admin/delivery-zones/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update delivery zone (admin)' })
  async updateZone(@Param('id') id: string, @Body() dto: Partial<ZoneDto>) { return { message: 'Delivery zone updated', data: await this.service.updateZone(id, dto) }; }

  @Delete('admin/delivery-zones/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete delivery zone (admin)' })
  async deleteZone(@Param('id') id: string) { return { message: 'Delivery zone deleted', data: await this.service.deleteZone(id) }; }
}
