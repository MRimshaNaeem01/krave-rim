import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Order, OrderSchema } from './schemas/order.schema';
import { OrderEvent, OrderEventSchema } from './schemas/order-event.schema';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { MenuItem, MenuItemSchema } from '../menu/schemas/menu-item.schema';
import { Restaurant, RestaurantSchema } from '../restaurants/schemas/restaurant.schema';
import { Address, AddressSchema } from '../addresses/schemas/address.schema';
import { Coupon, CouponSchema } from '../coupons/schemas/coupon.schema';
import { Setting, SettingSchema } from '../settings/schemas/setting.schema';
import { DeliveryZone, DeliveryZoneSchema } from '../settings/schemas/delivery-zone.schema';
import { NotificationsModule } from '../notifications/notifications.module';
import { RiderProfile, RiderProfileSchema } from '../riders/schemas/rider-profile.schema';
import { Delivery, DeliverySchema } from '../deliveries/schemas/delivery.schema';
import { Counter, CounterSchema } from '../common/schemas/counter.schema';
import { User, UserSchema } from '../users/schemas/user.schema';

@Module({
  imports: [
    NotificationsModule,
    MongooseModule.forFeature([
      { name: Order.name, schema: OrderSchema },
      { name: OrderEvent.name, schema: OrderEventSchema },
      { name: MenuItem.name, schema: MenuItemSchema },
      { name: Restaurant.name, schema: RestaurantSchema },
      { name: Address.name, schema: AddressSchema },
      { name: Coupon.name, schema: CouponSchema },
      { name: Setting.name, schema: SettingSchema },
      { name: DeliveryZone.name, schema: DeliveryZoneSchema },
      { name: RiderProfile.name, schema: RiderProfileSchema },
      { name: Delivery.name, schema: DeliverySchema },
      { name: Counter.name, schema: CounterSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  providers: [OrdersService],
  controllers: [OrdersController],
  exports: [OrdersService, MongooseModule],
})
export class OrdersModule {}
