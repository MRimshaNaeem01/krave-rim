import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ApprovalStatus, Restaurant, RestaurantDocument } from '../restaurants/schemas/restaurant.schema';
import { Favorite, FavoriteDocument } from './schemas/favorite.schema';

@Injectable()
export class FavoritesService {
  constructor(
    @InjectModel(Favorite.name) private favoriteModel: Model<FavoriteDocument>,
    @InjectModel(Restaurant.name) private restaurantModel: Model<RestaurantDocument>,
  ) {}

  async list(customerId: string) {
    const rows = await this.favoriteModel
      .find({ customerId: new Types.ObjectId(customerId) })
      .sort({ createdAt: -1 })
      .populate({
        path: 'restaurantId',
        match: { approvalStatus: ApprovalStatus.APPROVED },
      });
    return rows.map((row) => row.restaurantId).filter(Boolean);
  }

  async ids(customerId: string) {
    const rows = await this.favoriteModel
      .find({ customerId: new Types.ObjectId(customerId) })
      .select('restaurantId')
      .sort({ createdAt: -1 });
    return rows.map((row) => row.restaurantId.toString());
  }

  async add(customerId: string, restaurantId: string) {
    this.assertId(restaurantId);
    await this.assertApprovedRestaurant(restaurantId);
    const existing = await this.favoriteModel.findOne({
      customerId: new Types.ObjectId(customerId),
      restaurantId: new Types.ObjectId(restaurantId),
    });
    if (existing) return existing;
    return this.favoriteModel.create({
      customerId: new Types.ObjectId(customerId),
      restaurantId: new Types.ObjectId(restaurantId),
    });
  }

  async remove(customerId: string, restaurantId: string) {
    this.assertId(restaurantId);
    const doc = await this.favoriteModel.findOneAndDelete({
      customerId: new Types.ObjectId(customerId),
      restaurantId: new Types.ObjectId(restaurantId),
    });
    if (!doc) throw new NotFoundException('Favourite not found');
    return { deleted: true };
  }

  async toggle(customerId: string, restaurantId: string) {
    this.assertId(restaurantId);
    await this.assertApprovedRestaurant(restaurantId);
    const filter = {
      customerId: new Types.ObjectId(customerId),
      restaurantId: new Types.ObjectId(restaurantId),
    };
    const existing = await this.favoriteModel.findOne(filter);
    if (existing) {
      await this.favoriteModel.deleteOne({ _id: existing._id });
      return { favorited: false, restaurantId };
    }
    await this.favoriteModel.create(filter);
    return { favorited: true, restaurantId };
  }

  private assertId(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid restaurant');
  }

  private async assertApprovedRestaurant(restaurantId: string) {
    const restaurant = await this.restaurantModel.findOne({
      _id: restaurantId,
      approvalStatus: ApprovalStatus.APPROVED,
    });
    if (!restaurant) throw new NotFoundException('Restaurant not found');
  }
}
