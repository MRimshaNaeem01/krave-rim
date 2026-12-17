import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MenuItem, MenuItemDocument } from './schemas/menu-item.schema';
import { Restaurant, RestaurantDocument } from '../restaurants/schemas/restaurant.schema';
import { Category, CategoryDocument } from '../categories/schemas/category.schema';

@Injectable()
export class MenuService {
  constructor(
    @InjectModel(MenuItem.name) private itemModel: Model<MenuItemDocument>,
    @InjectModel(Restaurant.name) private restModel: Model<RestaurantDocument>,
    @InjectModel(Category.name) private catModel: Model<CategoryDocument>,
  ) {}

  private async myRestaurant(ownerId: string) {
    let r = await this.restModel.findOne({ ownerId: new Types.ObjectId(ownerId) });
    if (!r) {
      r = await this.restModel.create({
        ownerId: new Types.ObjectId(ownerId),
        name: 'My Restaurant',
        slug: `my-restaurant-${ownerId.toString().slice(-6)}`,
        description: '',
        address: '',
        phone: '',
        cuisineTypes: [],
        openingHours: [],
        minimumOrderAmount: 0,
        estimatedPreparationTime: 30,
        deliveryAvailability: true,
        isOpen: false,
        isTemporarilyPaused: false,
        approvalStatus: 'PENDING',
      } as any);
    }
    return r;
  }

  async create(ownerId: string, dto: any) {
    const r = await this.myRestaurant(ownerId);
    const cat = await this.catModel.findOne({ _id: dto.categoryId, restaurantId: r._id });
    if (!cat) throw new ForbiddenException('Category does not belong to your restaurant');
    return this.itemModel.create({ ...dto, restaurantId: r._id, categoryId: cat._id });
  }

  async update(ownerId: string, id: string, dto: any) {
    const r = await this.myRestaurant(ownerId);
    const item = await this.itemModel.findOne({ _id: id, restaurantId: r._id });
    if (!item) throw new NotFoundException('Menu item not found');
    if (dto.categoryId) {
      const cat = await this.catModel.findOne({ _id: dto.categoryId, restaurantId: r._id });
      if (!cat) throw new ForbiddenException('Category does not belong to your restaurant');
      dto.categoryId = cat._id;
    }
    Object.assign(item, dto);
    await item.save();
    return item;
  }

  async remove(ownerId: string, id: string) {
    const r = await this.myRestaurant(ownerId);
    const item = await this.itemModel.findOne({ _id: id, restaurantId: r._id });
    if (!item) throw new NotFoundException('Menu item not found');
    item.isAvailable = false;
    await item.save();
    return { deleted: true };
  }

  async listMine(ownerId: string) {
    const r = await this.myRestaurant(ownerId);
    return this.itemModel.find({ restaurantId: r._id }).populate('categoryId', 'name').sort({ createdAt: -1 });
  }

  async listByRestaurant(restaurantId: string, opts: { categoryId?: string; availableOnly?: boolean } = {}) {
    const filter: any = { restaurantId: new Types.ObjectId(restaurantId) };
    if (opts.availableOnly) filter.isAvailable = true;
    if (opts.categoryId) filter.categoryId = new Types.ObjectId(opts.categoryId);
    return this.itemModel.find(filter).populate('categoryId', 'name').sort({ isFeatured: -1, name: 1 });
  }

  async getById(id: string) {
    const item = await this.itemModel.findById(id).populate('categoryId', 'name').populate('restaurantId', 'name slug');
    if (!item) throw new NotFoundException('Menu item not found');
    return item;
  }
}
