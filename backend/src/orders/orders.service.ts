import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Order, OrderDocument, OrderStatus, PaymentMethod, PaymentStatus } from './schemas/order.schema';
import { OrderEvent, OrderEventDocument } from './schemas/order-event.schema';
import { MenuItem, MenuItemDocument } from '../menu/schemas/menu-item.schema';
import { Restaurant, RestaurantDocument } from '../restaurants/schemas/restaurant.schema';
import { Address, AddressDocument } from '../addresses/schemas/address.schema';
import { Coupon, CouponDocument, DiscountType } from '../coupons/schemas/coupon.schema';
import { Setting, SettingDocument } from '../settings/schemas/setting.schema';
import { DeliveryZone, DeliveryZoneDocument } from '../settings/schemas/delivery-zone.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { RiderProfile, RiderProfileDocument } from '../riders/schemas/rider-profile.schema';
import { Delivery, DeliveryDocument, DeliveryStatus } from '../deliveries/schemas/delivery.schema';
import { Counter, CounterDocument } from '../common/schemas/counter.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { generateOrderNumber } from '../common/utils/order-number';

const TRANSITIONS: Record<string, string[]> = {
  PENDING: ['CONFIRMED', 'REJECTED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY_FOR_PICKUP', 'CANCELLED'],
  READY_FOR_PICKUP: ['OUT_FOR_DELIVERY', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
  REJECTED: [],
};

@Injectable()
export class OrdersService {
  constructor(
    @InjectModel(Order.name) private orderModel: Model<OrderDocument>,
    @InjectModel(OrderEvent.name) private eventModel: Model<OrderEventDocument>,
    @InjectModel(MenuItem.name) private menuModel: Model<MenuItemDocument>,
    @InjectModel(Restaurant.name) private restModel: Model<RestaurantDocument>,
    @InjectModel(Address.name) private addrModel: Model<AddressDocument>,
    @InjectModel(Coupon.name) private couponModel: Model<CouponDocument>,
    @InjectModel(Setting.name) private settingModel: Model<SettingDocument>,
    @InjectModel(DeliveryZone.name) private zoneModel: Model<DeliveryZoneDocument>,
    @InjectModel(RiderProfile.name) private riderModel: Model<RiderProfileDocument>,
    @InjectModel(Delivery.name) private deliveryModel: Model<DeliveryDocument>,
    @InjectModel(Counter.name) private counterModel: Model<CounterDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private readonly notifications: NotificationsService,
  ) {}

  async checkout(customerId: string, dto: any) {
    const restaurant = await this.restModel.findById(dto.restaurantId);
    if (!restaurant) throw new BadRequestException('Restaurant not found');
    if (restaurant.approvalStatus !== 'APPROVED') throw new BadRequestException('Restaurant is not accepting orders');
    if (!restaurant.isOpen || restaurant.isTemporarilyPaused) throw new BadRequestException('Restaurant is currently unavailable');

    const address = await this.addrModel.findOne({ _id: dto.addressId, customerId: new Types.ObjectId(customerId) });
    if (!address) throw new BadRequestException('Delivery address not found');

    if (!dto.items?.length) throw new BadRequestException('Cart is empty');

    // validate items belong to restaurant and are available
    const itemIds = dto.items.map((i: any) => i.menuItemId);
    const menuItems = await this.menuModel.find({ _id: { $in: itemIds }, restaurantId: restaurant._id });
    const map = new Map(menuItems.map((m) => [m.id.toString(), m]));
    const orderItems: any[] = [];
    let subtotal = 0;
    for (const it of dto.items) {
      const m = map.get(it.menuItemId);
      if (!m) throw new BadRequestException(`Menu item not found: ${it.menuItemId}`);
      if (!m.isAvailable) throw new BadRequestException(`${m.name} is currently unavailable`);
      const qty = Math.max(1, Math.min(50, Number(it.quantity) || 1));
      const lineTotal = m.price * qty;
      subtotal += lineTotal;
      orderItems.push({
        menuItemId: m._id,
        name: m.name,
        price: m.price,
        quantity: qty,
        image: m.image,
        lineTotal,
      });
    }

    const settings = await this.getSettings();
    if (subtotal < (restaurant.minimumOrderAmount || 0)) {
      throw new BadRequestException(`Minimum order amount for this restaurant is PKR ${restaurant.minimumOrderAmount}`);
    }

    // delivery fee by zone (match area) fallback to restaurant/default
    let deliveryFee = settings.deliveryFee;
    const zone = await this.zoneModel.findOne({ isActive: true, city: address.city, areas: { $in: [address.area] } });
    if (zone) deliveryFee = zone.deliveryFee;
    if (settings.freeDeliveryThreshold != null && subtotal >= settings.freeDeliveryThreshold) deliveryFee = 0;

    // coupon
    let discount = 0;
    let couponCode: string | null = null;
    if (dto.couponCode) {
      const coupon = await this.couponModel.findOne({ code: dto.couponCode.toUpperCase().trim() });
      const now = new Date();
      if (!coupon || !coupon.isActive) throw new BadRequestException('Invalid coupon');
      if (coupon.startDate > now || coupon.expiryDate < now) throw new BadRequestException('Coupon is expired or not active');
      if (coupon.usageLimit != null && coupon.usageCount >= coupon.usageLimit) throw new BadRequestException('Coupon usage limit reached');
      if (subtotal < (coupon.minimumOrderAmount || 0)) throw new BadRequestException(`Coupon requires minimum order of PKR ${coupon.minimumOrderAmount}`);
      if (coupon.discountType === DiscountType.PERCENT) {
        discount = Math.round((subtotal * coupon.discountValue) / 100);
      } else {
        discount = Math.round(coupon.discountValue);
      }
      if (coupon.maximumDiscount != null) discount = Math.min(discount, coupon.maximumDiscount);
      discount = Math.max(0, Math.min(discount, subtotal));
      couponCode = coupon.code;
      await this.couponModel.updateOne({ _id: coupon._id }, { $inc: { usageCount: 1 } });
    }

    const totalAmount = Math.max(0, subtotal - discount + deliveryFee);
    const commissionPercentage = restaurant.commissionPercentage ?? settings.defaultCommissionPercentage ?? 10;
    const platformCommission = Math.round(((subtotal - discount) * commissionPercentage) / 100);
    const restaurantEarnings = Math.max(0, subtotal - discount - platformCommission);
    const riderEarning = settings.riderEarningPerDelivery ?? deliveryFee;

    const orderNumber = await this.nextOrderNumber();
    const order = await this.orderModel.create({
      orderNumber,
      customerId: new Types.ObjectId(customerId),
      restaurantId: restaurant._id,
      items: orderItems,
      subtotal,
      discount,
      deliveryFee,
      totalAmount,
      paymentMethod: PaymentMethod.COD,
      paymentStatus: PaymentStatus.PENDING,
      orderStatus: OrderStatus.PENDING,
      deliveryAddressSnapshot: {
        label: address.label,
        recipientName: address.recipientName,
        phone: address.phone,
        addressLine: address.addressLine,
        area: address.area,
        city: address.city,
        deliveryInstructions: address.deliveryInstructions,
      },
      restaurantSnapshot: {
        name: restaurant.name,
        phone: restaurant.phone,
        address: restaurant.address,
        slug: restaurant.slug,
      },
      customerNotes: dto.customerNotes || '',
      estimatedDeliveryTime: new Date(Date.now() + ((restaurant.estimatedPreparationTime || 30) + 25) * 60000),
      commissionPercentage,
      platformCommission,
      restaurantEarnings,
      riderEarning,
      couponCode,
    });

    await this.recordEvent(order.id, OrderStatus.PENDING, OrderStatus.PENDING, customerId, 'CUSTOMER', 'Order placed');
    await this.notify(restaurant.ownerId.toString(), 'New order received', `Order ${orderNumber} was placed.`, 'ORDER_NEW', order._id);
    await this.notify(customerId, 'Order placed', `Your order ${orderNumber} has been placed.`, 'ORDER_PLACED', order._id);
    return order;
  }

  async myOrders(customerId: string, query: any) {
    const page = Number(query.page) || 1;
    const limit = Math.min(Number(query.limit) || 10, 50);
    const filter: any = { customerId: new Types.ObjectId(customerId) };
    if (query.status) filter.orderStatus = query.status;
    const [items, total] = await Promise.all([
      this.orderModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      this.orderModel.countDocuments(filter),
    ]);
    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
  }

  async getByIdForUser(orderId: string, user: { userId: string; role: string }) {
    const order = await this.orderModel.findById(orderId)
      .populate('customerId', 'fullName phone email')
      .populate('restaurantId', 'name slug phone address ownerId')
      .populate('riderId', 'fullName phone');
    if (!order) throw new NotFoundException('Order not found');
    const role = user.role;
    if (role === 'ADMIN') return this.withEvents(order);
    if (role === 'CUSTOMER' && order.customerId._id.toString() === user.userId) return this.withEvents(order);
    if (role === 'RIDER' && order.riderId && order.riderId._id.toString() === user.userId) return this.withEvents(order);
    if (role === 'RESTAURANT') {
      const rest = await this.restModel.findOne({ ownerId: new Types.ObjectId(user.userId) });
      if (rest && order.restaurantId._id.toString() === rest.id) return this.withEvents(order);
    }
    throw new ForbiddenException('You do not have access to this order');
  }

  async restaurantOrders(ownerId: string, query: any) {
    const rest = await this.restModel.findOne({ ownerId: new Types.ObjectId(ownerId) });
    if (!rest) throw new ForbiddenException('Restaurant profile not found');
    const page = Number(query.page) || 1;
    const limit = Math.min(Number(query.limit) || 20, 100);
    const filter: any = { restaurantId: rest._id };
    if (query.status) filter.orderStatus = query.status;
    const [items, total] = await Promise.all([
      this.orderModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('customerId', 'fullName phone'),
      this.orderModel.countDocuments(filter),
    ]);
    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
  }

  async adminOrders(query: any) {
    const page = Number(query.page) || 1;
    const limit = Math.min(Number(query.limit) || 20, 100);
    const filter: any = {};
    if (query.status) filter.orderStatus = query.status;
    if (query.restaurantId) filter.restaurantId = new Types.ObjectId(query.restaurantId);
    if (query.customerId) filter.customerId = new Types.ObjectId(query.customerId);
    if (query.riderId) filter.riderId = new Types.ObjectId(query.riderId);
    if (query.orderNumber) filter.orderNumber = { $regex: query.orderNumber, $options: 'i' };
    const [items, total] = await Promise.all([
      this.orderModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
        .populate('customerId', 'fullName phone')
        .populate('restaurantId', 'name slug')
        .populate('riderId', 'fullName phone'),
      this.orderModel.countDocuments(filter),
    ]);
    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
  }

  async updateStatus(orderId: string, actor: { userId: string; role: string }, newStatus: OrderStatus, note?: string) {
    const order = await this.orderModel.findById(orderId);
    if (!order) throw new NotFoundException('Order not found');

    const from = order.orderStatus;
    if (from === newStatus) return order;
    const allowed = TRANSITIONS[from] || [];
    if (!allowed.includes(newStatus)) throw new BadRequestException(`Cannot change order from ${from} to ${newStatus}`);

    // role/ownership checks
    if (actor.role === 'CUSTOMER') {
      if (order.customerId.toString() !== actor.userId) throw new ForbiddenException('Not your order');
      if (newStatus !== OrderStatus.CANCELLED || from !== OrderStatus.PENDING) {
        throw new ForbiddenException('Customers can only cancel pending orders');
      }
      order.cancellationReason = note || 'Cancelled by customer';
    } else if (actor.role === 'RESTAURANT') {
      const rest = await this.restModel.findOne({ ownerId: new Types.ObjectId(actor.userId) });
      if (!rest || order.restaurantId.toString() !== rest.id) throw new ForbiddenException('Not your order');
      const allowedForRestaurant: OrderStatus[] = [OrderStatus.CONFIRMED, OrderStatus.REJECTED, OrderStatus.PREPARING, OrderStatus.READY_FOR_PICKUP, OrderStatus.CANCELLED];
      if (!allowedForRestaurant.includes(newStatus)) throw new ForbiddenException('Restaurant cannot perform this status change');
      if (newStatus === OrderStatus.REJECTED) order.rejectionReason = note || 'Rejected by restaurant';
      if (newStatus === OrderStatus.CANCELLED) order.cancellationReason = note || 'Cancelled by restaurant';
    } else if (actor.role === 'RIDER') {
      if (!order.riderId || order.riderId.toString() !== actor.userId) throw new ForbiddenException('Not your delivery');
      const allowedForRider: OrderStatus[] = [OrderStatus.OUT_FOR_DELIVERY, OrderStatus.DELIVERED];
      if (!allowedForRider.includes(newStatus)) throw new ForbiddenException('Rider cannot perform this status change');
      if (newStatus === OrderStatus.DELIVERED) {
        order.paymentStatus = PaymentStatus.PAID; // COD collected
      }
    } else if (actor.role === 'ADMIN') {
      // admin can do any valid transition
      if (newStatus === OrderStatus.CANCELLED) order.cancellationReason = note || 'Cancelled by admin';
      if (newStatus === OrderStatus.REJECTED) order.rejectionReason = note || 'Rejected by admin';
      if (newStatus === OrderStatus.DELIVERED) order.paymentStatus = PaymentStatus.PAID;
    } else {
      throw new ForbiddenException('Invalid role');
    }

    order.orderStatus = newStatus;
    await order.save();
    await this.recordEvent(order.id, from, newStatus, actor.userId, actor.role, note || '');

    // notifications
    await this.notify(order.customerId.toString(), 'Order update', `Your order ${order.orderNumber} is now ${newStatus.replace(/_/g, ' ').toLowerCase()}.`, `ORDER_${newStatus}`, order._id);
    const rest = await this.restModel.findById(order.restaurantId);
    if (rest) {
      await this.notify(rest.ownerId.toString(), 'Order update', `Order ${order.orderNumber} is now ${newStatus.replace(/_/g, ' ').toLowerCase()}.`, `ORDER_${newStatus}`, order._id);
    }
    if (order.riderId && actor.role !== 'RIDER') {
      await this.notify(order.riderId.toString(), 'Order update', `Order ${order.orderNumber} is now ${newStatus.replace(/_/g, ' ').toLowerCase()}.`, `ORDER_${newStatus}`, order._id);
    }

    // update delivery record / rider stats
    if (order.riderId) {
      const delivery = await this.deliveryModel.findOne({ orderId: order._id });
      if (delivery) {
        if (newStatus === OrderStatus.OUT_FOR_DELIVERY) { delivery.deliveryStatus = DeliveryStatus.OUT_FOR_DELIVERY; delivery.pickedUpAt = delivery.pickedUpAt || new Date(); }
        if (newStatus === OrderStatus.DELIVERED) { delivery.deliveryStatus = DeliveryStatus.DELIVERED; delivery.deliveredAt = new Date(); }
        await delivery.save();
      }
      if (newStatus === OrderStatus.DELIVERED) {
        await this.riderModel.updateOne({ userId: order.riderId }, { $inc: { totalDeliveries: 1, totalEarnings: order.riderEarning || 0 } });
      }
    }

    return order;
  }

  async assignRider(orderId: string, riderUserId: string, adminUserId: string) {
    const order = await this.orderModel.findById(orderId);
    if (!order) throw new NotFoundException('Order not found');
    if (![OrderStatus.CONFIRMED, OrderStatus.PREPARING, OrderStatus.READY_FOR_PICKUP].includes(order.orderStatus)) {
      throw new BadRequestException('Order is not in a state that allows rider assignment');
    }
    const rider = await this.riderModel.findOne({ userId: new Types.ObjectId(riderUserId), isActive: true });
    if (!rider) throw new BadRequestException('Active rider not found');
    const riderUser = await this.userModel.findById(riderUserId);
    const riderName = riderUser?.fullName || 'Rider';

    order.riderId = new Types.ObjectId(riderUserId);
    await order.save();

    await this.deliveryModel.findOneAndUpdate(
      { orderId: order._id },
      { orderId: order._id, riderId: new Types.ObjectId(riderUserId), assignedBy: new Types.ObjectId(adminUserId), assignedAt: new Date(), deliveryStatus: DeliveryStatus.ASSIGNED },
      { upsert: true, new: true },
    );

    await this.recordEvent(order.id, order.orderStatus, order.orderStatus, adminUserId, 'ADMIN', `Rider assigned: ${riderName}`);
    await this.notify(riderUserId, 'Delivery assigned', `You have been assigned order ${order.orderNumber}.`, 'DELIVERY_ASSIGNED', order._id);
    await this.notify(order.customerId.toString(), 'Rider assigned', `${riderName} will deliver your order ${order.orderNumber}.`, 'RIDER_ASSIGNED', order._id);
    return this.orderModel.findById(order._id).populate('riderId', 'fullName phone');
  }

  async getRiderOrders(riderUserId: string) {
    return this.orderModel.find({ riderId: new Types.ObjectId(riderUserId) }).sort({ createdAt: -1 }).limit(100)
      .populate('restaurantId', 'name address phone slug')
      .populate('customerId', 'fullName phone');
  }

  async getRestaurantStats(ownerId: string) {
    const rest = await this.restModel.findOne({ ownerId: new Types.ObjectId(ownerId) });
    if (!rest) throw new ForbiddenException('Restaurant profile not found');
    const today = new Date(); today.setHours(0,0,0,0);
    const [totalOrders, pendingOrders, completedOrders, todayOrders, revenueAgg] = await Promise.all([
      this.orderModel.countDocuments({ restaurantId: rest._id }),
      this.orderModel.countDocuments({ restaurantId: rest._id, orderStatus: { $in: [OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.PREPARING] } }),
      this.orderModel.countDocuments({ restaurantId: rest._id, orderStatus: OrderStatus.DELIVERED }),
      this.orderModel.countDocuments({ restaurantId: rest._id, createdAt: { $gte: today } }),
      this.orderModel.aggregate([
        { $match: { restaurantId: rest._id, orderStatus: OrderStatus.DELIVERED } },
        { $group: { _id: null, gross: { $sum: '$subtotal' }, net: { $sum: '$restaurantEarnings' }, commission: { $sum: '$platformCommission' } } },
      ]),
    ]);
    const rev = revenueAgg[0] || { gross: 0, net: 0, commission: 0 };
    return { totalOrders, pendingOrders, completedOrders, todayOrders, grossSales: rev.gross, netEarnings: rev.net, commissionPaid: rev.commission };
  }

  private async withEvents(order: OrderDocument) {
    const events = await this.eventModel.find({ orderId: order._id }).sort({ createdAt: 1 });
    return { ...order.toObject(), events };
  }

  private async recordEvent(orderId: string, previousStatus: string, newStatus: string, changedBy: string, actorRole: string, note: string) {
    await this.eventModel.create({ orderId: new Types.ObjectId(orderId), previousStatus, newStatus, changedBy: new Types.ObjectId(changedBy), actorRole, note });
  }

  private async notify(recipientId: string, title: string, message: string, type: string, relatedOrderId: Types.ObjectId | null) {
    try {
      await this.notifications.create({ recipientId, title, message, type, relatedOrderId });
    } catch { /* notification failure should not break order flow */ }
  }

  private async getSettings() {
    let s = await this.settingModel.findOne({ key: 'default' });
    if (!s) s = await this.settingModel.create({ key: 'default' });
    return s;
  }

  private async nextOrderNumber() {
    const year = new Date().getFullYear();
    const key = `order-${year}`;
    const counter = await this.counterModel.findOneAndUpdate(
      { key },
      { $inc: { seq: 1 } },
      { new: true, upsert: true },
    );
    return generateOrderNumber(counter.seq);
  }
}
