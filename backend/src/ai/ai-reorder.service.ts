import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Order, OrderDocument } from '../orders/schemas/order.schema';
import { MenuItem, MenuItemDocument } from '../menu/schemas/menu-item.schema';
import { Restaurant, RestaurantDocument } from '../restaurants/schemas/restaurant.schema';
import { Setting, SettingDocument } from '../settings/schemas/setting.schema';
import { DeliveryZone, DeliveryZoneDocument } from '../settings/schemas/delivery-zone.schema';
import type { AiReorderHistory, AiReorderItem, AiReorderPreview } from './interfaces/ai.interfaces';

@Injectable()
export class AiReorderService {
  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    @InjectModel(MenuItem.name) private readonly menuModel: Model<MenuItemDocument>,
    @InjectModel(Restaurant.name) private readonly restaurantModel: Model<RestaurantDocument>,
    @InjectModel(Setting.name) private readonly settingModel: Model<SettingDocument>,
    @InjectModel(DeliveryZone.name) private readonly zoneModel: Model<DeliveryZoneDocument>,
  ) {}

  async history(customerId: string): Promise<AiReorderHistory> {
    const orders = await this.orderModel
      .find({ customerId: new Types.ObjectId(customerId), orderStatus: { $nin: ['CANCELLED', 'REJECTED'] } })
      .sort({ createdAt: -1 })
      .limit(12);
    const previews = await Promise.all(orders.map((order) => this.buildPreview(order)));
    return {
      orders: previews,
      message: previews.length ? 'Choose a previous order to reorder.' : 'You have no previous orders yet.',
    };
  }

  async preview(customerId: string, orderId: string, itemIds?: string[]): Promise<AiReorderPreview> {
    if (!Types.ObjectId.isValid(orderId)) throw new NotFoundException('Order not found');
    const order = await this.orderModel.findOne({
      _id: new Types.ObjectId(orderId),
      customerId: new Types.ObjectId(customerId),
    });
    if (!order) throw new NotFoundException('Order not found');
    return this.buildPreview(order, itemIds);
  }

  private async buildPreview(order: OrderDocument, itemIds?: string[]): Promise<AiReorderPreview> {
    const restaurant = await this.restaurantModel.findById(order.restaurantId);
    const allowedIds = itemIds?.length ? new Set(itemIds) : null;
    const orderedItems = allowedIds ? order.items.filter((item) => allowedIds.has(item.menuItemId.toString())) : order.items;
    const menuItems = await this.menuModel.find({
      _id: { $in: orderedItems.map((item) => item.menuItemId) },
      restaurantId: order.restaurantId,
    });
    const menuMap = new Map(menuItems.map((item) => [item.id, item]));
    const settings = await this.getSettings();
    const restaurantOpen = Boolean(restaurant?.isOpen && !restaurant.isTemporarilyPaused);
    const restaurantApproved = restaurant?.approvalStatus === 'APPROVED';

    const items: AiReorderItem[] = orderedItems.map((ordered) => {
      const current = menuMap.get(ordered.menuItemId.toString());
      const currentPrice = current ? current.price : null;
      const isAvailable = Boolean(current?.isAvailable && restaurantOpen && restaurantApproved);
      return {
        menuItemId: ordered.menuItemId.toString(),
        name: current?.name || ordered.name,
        previousPrice: ordered.price,
        currentPrice,
        priceChanged: currentPrice !== null && currentPrice !== ordered.price,
        quantity: ordered.quantity,
        image: current?.image ?? ordered.image ?? null,
        isAvailable,
        isOnMenu: Boolean(current),
      };
    });

    const availableItems = items.filter((item) => item.isAvailable && item.currentPrice !== null);
    const unavailableItems = items.filter((item) => !item.isAvailable);
    const availableSubtotal = availableItems.reduce((sum, item) => sum + (item.currentPrice || 0) * item.quantity, 0);
    const zone = await this.zoneModel.findOne({
      isActive: true,
      city: order.deliveryAddressSnapshot?.city,
      areas: { $in: [order.deliveryAddressSnapshot?.area] },
    });
    let deliveryFee = zone?.deliveryFee ?? settings.deliveryFee ?? 0;
    if (settings.freeDeliveryThreshold != null && availableSubtotal >= settings.freeDeliveryThreshold) deliveryFee = 0;
    const canReorder = Boolean(restaurantOpen && restaurantApproved && availableItems.length);

    const messages: string[] = [];
    if (restaurant && !restaurantApproved) messages.push('This restaurant is no longer available on KraveRim.');
    else if (restaurant && !restaurantOpen) messages.push('This restaurant is currently closed.');
    if (unavailableItems.length) {
      messages.push(
        `${unavailableItems.length} item${unavailableItems.length === 1 ? ' is' : 's are'} no longer available.`,
      );
    }
    if (!availableItems.length) messages.push('None of the items from this order are currently available.');
    if (items.some((item) => item.priceChanged)) messages.push('Some prices have changed since this order.');

    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      orderedAt: (order as any).createdAt ? new Date((order as any).createdAt).toISOString() : new Date().toISOString(),
      orderStatus: order.orderStatus,
      restaurantId: restaurant?.id || order.restaurantId.toString(),
      restaurantName: restaurant?.name || order.restaurantSnapshot?.name || 'Restaurant',
      restaurantSlug: restaurant?.slug || order.restaurantSnapshot?.slug || '',
      restaurantMinimumOrder: restaurant?.minimumOrderAmount || 0,
      restaurantOpen,
      restaurantApproved,
      items,
      unavailableItems,
      availableSubtotal,
      deliveryFee,
      estimatedTotal: availableSubtotal + deliveryFee,
      canReorder,
      message: messages.join(' ') || 'All items are available at current menu prices.',
    };
  }

  private async getSettings(): Promise<SettingDocument> {
    let settings = await this.settingModel.findOne({ key: 'default' });
    if (!settings) settings = await this.settingModel.create({ key: 'default' });
    return settings;
  }
}
