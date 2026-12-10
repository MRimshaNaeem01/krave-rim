import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Order, OrderDocument, OrderStatus } from '../orders/schemas/order.schema';
import { Restaurant, RestaurantDocument } from '../restaurants/schemas/restaurant.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { RiderProfile, RiderProfileDocument } from '../riders/schemas/rider-profile.schema';
import { Role } from '../common/utils/roles.enum';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectModel(Order.name) private orderModel: Model<OrderDocument>,
    @InjectModel(Restaurant.name) private restModel: Model<RestaurantDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(RiderProfile.name) private riderModel: Model<RiderProfileDocument>,
  ) {}

  async adminOverview() {
    const [totalCustomers, totalRestaurants, approvedRestaurants, pendingRestaurants, activeRiders, totalOrders, pendingOrders, completedOrders, cancelledOrders, revenueAgg] = await Promise.all([
      this.userModel.countDocuments({ role: Role.CUSTOMER }),
      this.restModel.countDocuments({}),
      this.restModel.countDocuments({ approvalStatus: 'APPROVED' }),
      this.restModel.countDocuments({ approvalStatus: 'PENDING' }),
      this.riderModel.countDocuments({ isActive: true }),
      this.orderModel.countDocuments({}),
      this.orderModel.countDocuments({ orderStatus: { $in: [OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.PREPARING, OrderStatus.READY_FOR_PICKUP, OrderStatus.OUT_FOR_DELIVERY] } }),
      this.orderModel.countDocuments({ orderStatus: OrderStatus.DELIVERED }),
      this.orderModel.countDocuments({ orderStatus: { $in: [OrderStatus.CANCELLED, OrderStatus.REJECTED] } }),
      this.orderModel.aggregate([
        { $match: { orderStatus: { $ne: OrderStatus.CANCELLED } } },
        { $group: { _id: null, grossOrderValue: { $sum: '$totalAmount' }, platformCommission: { $sum: '$platformCommission' }, deliveryRevenue: { $sum: '$deliveryFee' } } },
      ]),
    ]);
    const rev = revenueAgg[0] || { grossOrderValue: 0, platformCommission: 0, deliveryRevenue: 0 };
    return {
      totalCustomers, totalRestaurants, approvedRestaurants, pendingRestaurants, activeRiders,
      totalOrders, pendingOrders, completedOrders, cancelledOrders,
      grossOrderValue: rev.grossOrderValue, platformCommission: rev.platformCommission, deliveryRevenue: rev.deliveryRevenue,
    };
  }
}
