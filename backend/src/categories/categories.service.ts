import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Category, CategoryDocument } from './schemas/category.schema';
import { Restaurant, RestaurantDocument } from '../restaurants/schemas/restaurant.schema';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectModel(Category.name) private catModel: Model<CategoryDocument>,
    @InjectModel(Restaurant.name) private restModel: Model<RestaurantDocument>,
  ) {}

  private async myRestaurant(ownerId: string) {
    let r = await this.restModel.findOne({ ownerId: new Types.ObjectId(ownerId) });
    if (!r) {
      // Self-heal for owners created before auto-provisioning.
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
    return this.catModel.create({ ...dto, restaurantId: r._id });
  }

  async update(ownerId: string, id: string, dto: any) {
    const r = await this.myRestaurant(ownerId);
    const cat = await this.catModel.findOne({ _id: id, restaurantId: r._id });
    if (!cat) throw new NotFoundException('Category not found');
    Object.assign(cat, dto);
    await cat.save();
    return cat;
  }

  async remove(ownerId: string, id: string) {
    const r = await this.myRestaurant(ownerId);
    const cat = await this.catModel.findOne({ _id: id, restaurantId: r._id });
    if (!cat) throw new NotFoundException('Category not found');
    cat.isActive = false;
    await cat.save();
    return { deleted: true };
  }

  async listByRestaurant(restaurantId: string) {
    return this.catModel.find({ restaurantId, isActive: true }).sort({ displayOrder: 1, name: 1 });
  }

  async listMine(ownerId: string) {
    const r = await this.myRestaurant(ownerId);
    return this.catModel.find({ restaurantId: r._id }).sort({ displayOrder: 1, name: 1 });
  }
}
