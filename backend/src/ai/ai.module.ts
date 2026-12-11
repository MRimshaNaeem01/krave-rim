import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MenuModule } from '../menu/menu.module';
import { MenuItem, MenuItemSchema } from '../menu/schemas/menu-item.schema';
import { Restaurant, RestaurantSchema } from '../restaurants/schemas/restaurant.schema';
import { Category, CategorySchema } from '../categories/schemas/category.schema';
import { Order, OrderSchema } from '../orders/schemas/order.schema';
import { Favorite, FavoriteSchema } from '../favorites/schemas/favorite.schema';
import { Setting, SettingSchema } from '../settings/schemas/setting.schema';
import { DeliveryZone, DeliveryZoneSchema } from '../settings/schemas/delivery-zone.schema';
import { Coupon, CouponSchema } from '../coupons/schemas/coupon.schema';
import { Address, AddressSchema } from '../addresses/schemas/address.schema';
import { AiChatMessage, AiChatMessageSchema } from './schemas/ai-chat-message.schema';
import { AiUsageLog, AiUsageLogSchema } from './schemas/ai-usage-log.schema';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { AiProviderService } from './ai-provider.service';
import { AiNluService } from './ai-nlu.service';
import { AiSearchService } from './ai-search.service';
import { AiRecommendationService } from './ai-recommendation.service';
import { AiMealPlannerService } from './ai-meal-planner.service';
import { AiReorderService } from './ai-reorder.service';
import { AiMenuDescriptionService } from './ai-menu-description.service';
import { AiChatService } from './ai-chat.service';
import { AiLanguageService } from './ai-language.service';

@Module({
  imports: [
    MenuModule,
    MongooseModule.forFeature([
      { name: AiChatMessage.name, schema: AiChatMessageSchema },
      { name: AiUsageLog.name, schema: AiUsageLogSchema },
      { name: MenuItem.name, schema: MenuItemSchema },
      { name: Restaurant.name, schema: RestaurantSchema },
      { name: Category.name, schema: CategorySchema },
      { name: Order.name, schema: OrderSchema },
      { name: Favorite.name, schema: FavoriteSchema },
      { name: Setting.name, schema: SettingSchema },
      { name: DeliveryZone.name, schema: DeliveryZoneSchema },
      { name: Coupon.name, schema: CouponSchema },
      { name: Address.name, schema: AddressSchema },
    ]),
  ],
  controllers: [AiController],
  providers: [
    AiProviderService,
    AiNluService,
    AiLanguageService,
    AiSearchService,
    AiRecommendationService,
    AiMealPlannerService,
    AiReorderService,
    AiMenuDescriptionService,
    AiChatService,
    AiService,
  ],
})
export class AiModule {}
