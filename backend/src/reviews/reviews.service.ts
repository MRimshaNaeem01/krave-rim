import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Review, ReviewDocument } from './schemas/review.schema';
import { Order, OrderDocument, OrderStatus } from '../orders/schemas/order.schema';
import { Restaurant, RestaurantDocument } from '../restaurants/schemas/restaurant.schema';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectModel(Review.name) private reviewModel: Model<ReviewDocument>,
    @InjectModel(Order.name) private orderModel: Model<OrderDocument>,
    @InjectModel(Restaurant.name) private restModel: Model<RestaurantDocument>,
  ) {}

  async create(customerId: string, dto: any) {
    const order = await this.orderModel.findOne({ _id: dto.orderId, customerId: new Types.ObjectId(customerId) });
    if (!order) throw new ForbiddenException('Order not found');
    if (order.orderStatus !== OrderStatus.DELIVERED) throw new BadRequestException('You can only review delivered orders');
    const existing = await this.reviewModel.findOne({ orderId: order._id });
    if (existing) throw new BadRequestException('This order has already been reviewed');
    const review = await this.reviewModel.create({
      customerId: new Types.ObjectId(customerId),
      restaurantId: order.restaurantId,
      orderId: order._id,
      rating: dto.rating,
      comment: dto.comment || '',
    });
    await this.recalcRestaurantRating(order.restaurantId.toString());
    return review;
  }

  async listByRestaurant(restaurantId: string) {
    return this.reviewModel.find({ restaurantId, isVisible: true }).populate('customerId', 'fullName').sort({ createdAt: -1 }).limit(50);
  }

  async listMine(customerId: string) {
    return this.reviewModel.find({ customerId }).populate('restaurantId', 'name slug').sort({ createdAt: -1 });
  }

  private async recalcRestaurantRating(restaurantId: string) {
    const agg = await this.reviewModel.aggregate([
      { $match: { restaurantId: new Types.ObjectId(restaurantId), isVisible: true } },
      { $group: { _id: '$restaurantId', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    const { avg = 0, count = 0 } = agg[0] || {};
    await this.restModel.findByIdAndUpdate(restaurantId, { averageRating: Math.round(avg * 10) / 10, totalReviews: count });
  }
}
