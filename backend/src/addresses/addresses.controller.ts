import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/utils/roles.enum';
import { AddressesService } from './addresses.service';

class AddressDto {
  @ApiPropertyOptional() @IsOptional() @IsString() label?: string;
  @ApiPropertyOptional() @IsString() recipientName: string;
  @ApiPropertyOptional() @IsString() phone: string;
  @ApiPropertyOptional() @IsString() addressLine: string;
  @ApiPropertyOptional() @IsString() area: string;
  @ApiPropertyOptional() @IsOptional() @IsString() city?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() deliveryInstructions?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isDefault?: boolean;
}

@ApiTags('Addresses')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.CUSTOMER)
@Controller('addresses')
export class AddressesController {
  constructor(private readonly service: AddressesService) {}

  @Get()
  @ApiOperation({ summary: 'List my addresses' })
  async list(@CurrentUser('userId') userId: string) {
    return { message: 'Addresses fetched', data: await this.service.list(userId) };
  }

  @Post()
  @ApiOperation({ summary: 'Create address' })
  async create(@CurrentUser('userId') userId: string, @Body() dto: AddressDto) {
    return { message: 'Address created', data: await this.service.create(userId, dto) };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update address' })
  async update(@CurrentUser('userId') userId: string, @Param('id') id: string, @Body() dto: Partial<AddressDto>) {
    return { message: 'Address updated', data: await this.service.update(userId, id, dto) };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete address' })
  async remove(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return { message: 'Address deleted', data: await this.service.remove(userId, id) };
  }
}
