import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MenuItem, MenuItemSchema } from './schemas/menu-item.schema';
import { MenuService } from './menu.service';
import { MenuController } from './menu.controller';
import { Restaurant, RestaurantSchema } from '../restaurants/schemas/restaurant.schema';
import { Category, CategorySchema } from '../categories/schemas/category.schema';

@Module({
  imports: [MongooseModule.forFeature([
    { name: MenuItem.name, schema: MenuItemSchema },
    { name: Restaurant.name, schema: RestaurantSchema },
    { name: Category.name, schema: CategorySchema },
  ])],
  providers: [MenuService],
  controllers: [MenuController],
  exports: [MenuService, MongooseModule],
})
export class MenuModule {}
