import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Order, OrderSchema } from '../orders/schemas/order.schema';
import { Restaurant, RestaurantSchema } from '../restaurants/schemas/restaurant.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { RiderProfile, RiderProfileSchema } from '../riders/schemas/rider-profile.schema';
import { AnalyticsService } from './analytics.service';
import { AnalyticsController } from './analytics.controller';

@Module({
  imports: [MongooseModule.forFeature([
    { name: Order.name, schema: OrderSchema },
    { name: Restaurant.name, schema: RestaurantSchema },
    { name: User.name, schema: UserSchema },
    { name: RiderProfile.name, schema: RiderProfileSchema },
  ])],
  providers: [AnalyticsService],
  controllers: [AnalyticsController],
})
export class AnalyticsModule {}
