import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/utils/roles.enum';
import { RidersService } from './riders.service';

class CreateRiderDto {
  @ApiPropertyOptional() @IsString() fullName: string;
  @ApiPropertyOptional() @IsEmail() email: string;
  @ApiPropertyOptional() @IsString() phone: string;
  @ApiPropertyOptional() @IsString() @MinLength(8) password: string;
  @ApiPropertyOptional() @IsOptional() @IsString() vehicleType?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() vehicleNumber?: string;
}
class UpdateRiderDto {
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isAvailable?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() vehicleType?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() vehicleNumber?: string;
}
class AvailabilityDto { @ApiPropertyOptional() @IsBoolean() isAvailable: boolean; }

@ApiTags('Riders')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class RidersController {
  constructor(private readonly service: RidersService) {}

  @Post('admin/riders')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create rider (admin)' })
  async create(@Body() dto: CreateRiderDto) { return { message: 'Rider created', data: await this.service.createRider(dto) }; }

  @Get('admin/riders')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'List riders (admin)' })
  async list() { return { message: 'Riders fetched', data: await this.service.list() }; }

  @Patch('admin/riders/:id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Update rider profile (admin)' })
  async update(@Param('id') id: string, @Body() dto: UpdateRiderDto) { return { message: 'Rider updated', data: await this.service.adminUpdate(id, dto) }; }

  @Get('riders/me')
  @Roles(Role.RIDER)
  @ApiOperation({ summary: 'Get my rider profile' })
  async me(@CurrentUser('userId') userId: string) { return { message: 'Rider profile fetched', data: await this.service.getMe(userId) }; }

  @Patch('riders/me/availability')
  @Roles(Role.RIDER)
  @ApiOperation({ summary: 'Update my availability' })
  async availability(@CurrentUser('userId') userId: string, @Body() dto: AvailabilityDto) { return { message: 'Availability updated', data: await this.service.updateAvailability(userId, dto.isAvailable) }; }
}
