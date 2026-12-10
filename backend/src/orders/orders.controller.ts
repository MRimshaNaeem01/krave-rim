import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsArray, IsEnum, IsMongoId, IsOptional, IsString, Min, ValidateNested, IsInt } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/utils/roles.enum';
import { OrderStatus } from './schemas/order.schema';
import { OrdersService } from './orders.service';

class CheckoutItemDto {
  @ApiProperty() @IsMongoId() menuItemId: string;
  @ApiProperty() @IsInt() @Min(1) quantity: number;
}
class CheckoutDto {
  @ApiProperty() @IsMongoId() restaurantId: string;
  @ApiProperty() @IsMongoId() addressId: string;
  @ApiProperty({ type: [CheckoutItemDto] }) @IsArray() @ValidateNested({ each: true }) @Type(() => CheckoutItemDto) items: CheckoutItemDto[];
  @ApiPropertyOptional() @IsOptional() @IsString() couponCode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() customerNotes?: string;
}
class UpdateStatusDto {
  @ApiProperty({ enum: OrderStatus }) @IsEnum(OrderStatus) status: OrderStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() note?: string;
}
class AssignRiderDto {
  @ApiProperty() @IsMongoId() riderId: string;
}

@ApiTags('Orders')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class OrdersController {
  constructor(private readonly service: OrdersService) {}

  @Post('orders/checkout')
  @Roles(Role.CUSTOMER)
  @ApiOperation({ summary: 'Checkout and create COD order (customer)' })
  async checkout(@CurrentUser('userId') userId: string, @Body() dto: CheckoutDto) {
    return { message: 'Order placed successfully', data: await this.service.checkout(userId, dto) };
  }

  @Get('orders/my')
  @Roles(Role.CUSTOMER)
  @ApiOperation({ summary: 'List my orders (customer)' })
  async myOrders(@CurrentUser('userId') userId: string, @Query() query: any) {
    const r = await this.service.myOrders(userId, query);
    return { message: 'Orders fetched', data: r.items, meta: r.meta };
  }

  @Get('orders/restaurant')
  @Roles(Role.RESTAURANT)
  @ApiOperation({ summary: 'List restaurant orders (restaurant owner)' })
  async restaurantOrders(@CurrentUser('userId') userId: string, @Query() query: any) {
    const r = await this.service.restaurantOrders(userId, query);
    return { message: 'Orders fetched', data: r.items, meta: r.meta };
  }

  @Get('orders/restaurant/stats')
  @Roles(Role.RESTAURANT)
  @ApiOperation({ summary: 'Get restaurant order stats' })
  async restaurantStats(@CurrentUser('userId') userId: string) {
    return { message: 'Stats fetched', data: await this.service.getRestaurantStats(userId) };
  }

  @Get('orders/rider')
  @Roles(Role.RIDER)
  @ApiOperation({ summary: 'List assigned rider orders' })
  async riderOrders(@CurrentUser('userId') userId: string) {
    return { message: 'Rider orders fetched', data: await this.service.getRiderOrders(userId) };
  }

  @Get('admin/orders')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'List all orders (admin)' })
  async adminOrders(@Query() query: any) {
    const r = await this.service.adminOrders(query);
    return { message: 'Orders fetched', data: r.items, meta: r.meta };
  }

  @Get('orders/:id')
  @Roles(Role.CUSTOMER, Role.RESTAURANT, Role.RIDER, Role.ADMIN)
  @ApiOperation({ summary: 'Get order details (role/ownership enforced)' })
  async getById(@Param('id') id: string, @CurrentUser() user: any) {
    return { message: 'Order fetched', data: await this.service.getByIdForUser(id, user) };
  }

  @Patch('orders/:id/status')
  @Roles(Role.CUSTOMER, Role.RESTAURANT, Role.RIDER, Role.ADMIN)
  @ApiOperation({ summary: 'Update order status (role/transition enforced)' })
  async updateStatus(@Param('id') id: string, @CurrentUser() user: any, @Body() dto: UpdateStatusDto) {
    return { message: 'Order status updated', data: await this.service.updateStatus(id, user, dto.status, dto.note) };
  }

  @Patch('admin/orders/:id/assign-rider')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Assign rider to order (admin)' })
  async assign(@Param('id') id: string, @CurrentUser('userId') adminId: string, @Body() dto: AssignRiderDto) {
    return { message: 'Rider assigned', data: await this.service.assignRider(id, dto.riderId, adminId) };
  }
}
