import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MenuItem, MenuItemDocument } from '../menu/schemas/menu-item.schema';
import { Restaurant, RestaurantDocument } from '../restaurants/schemas/restaurant.schema';
import { Order, OrderDocument } from '../orders/schemas/order.schema';
import { Favorite, FavoriteDocument } from '../favorites/schemas/favorite.schema';
import { AiUsageLog, AiUsageLogDocument } from './schemas/ai-usage-log.schema';
import { AiSearchService } from './ai-search.service';
import type { AiFoodItem, AiRecommendationResult } from './interfaces/ai.interfaces';

interface Candidate {
  item: MenuItemDocument;
  restaurant: RestaurantDocument;
  categoryName: string;
  orderCount: number;
  score: number;
  reason: string;
}

@Injectable()
export class AiRecommendationService {
  constructor(
    @InjectModel(MenuItem.name) private readonly menuModel: Model<MenuItemDocument>,
    @InjectModel(Restaurant.name) private readonly restaurantModel: Model<RestaurantDocument>,
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    @InjectModel(Favorite.name) private readonly favoriteModel: Model<FavoriteDocument>,
    @InjectModel(AiUsageLog.name) private readonly usageModel: Model<AiUsageLogDocument>,
    private readonly searchService: AiSearchService,
  ) {}

  async recommendations(customerId?: string, limit = 10): Promise<AiRecommendationResult> {
    const safeLimit = Math.max(1, Math.min(limit, 20));
    const restaurants = await this.restaurantModel.find({
      approvalStatus: 'APPROVED',
      isOpen: true,
      isTemporarilyPaused: false,
      deliveryAvailability: true,
    });
    if (!restaurants.length) {
      return { items: [], personalized: false, message: 'No open restaurants are available right now.' };
    }
    const restaurantMap = new Map(restaurants.map((r) => [r.id.toString(), r]));
    const items = await this.menuModel
      .find({ restaurantId: { $in: restaurants.map((r) => r._id) }, isAvailable: true })
      .populate('categoryId', 'name')
      .limit(700);
    if (!items.length) {
      return { items: [], personalized: false, message: 'No available menu items were found.' };
    }

    const popularity = await this.searchService.popularItemIds(200);
    const history = customerId ? await this.historySignals(customerId) : null;
    const seenItemIds = customerId ? await this.recentImpressionIds(customerId) : new Set<string>();

    const scored = items
      .map((item): Candidate | null => {
        const restaurant = restaurantMap.get(item.restaurantId.toString());
        if (!restaurant) return null;
        const categoryName = String((item.categoryId as any)?.name || '');
        const orderCount = popularity.get(item.id.toString()) || 0;
        let score = (restaurant.averageRating || 0) * 1.1 + (item.isFeatured ? 1.5 : 0);
        score += Math.min(orderCount, 10) * 1.4;
        const reasons: string[] = [];

        if (history) {
          if (history.favoriteRestaurantIds.has(restaurant.id)) {
            score += 9;
            reasons.push('From a restaurant you saved');
          }
          const restaurantOrders = history.restaurantCounts.get(restaurant.id) || 0;
          if (restaurantOrders > 0) {
            score += 6 + Math.min(restaurantOrders, 4);
            reasons.push(`Because you ordered from ${restaurant.name}`);
          }
          if (history.cuisines.has('any') || (restaurant.cuisineTypes || []).some((c) => history.cuisines.has(c.toLowerCase()))) {
            score += 4;
            if (!reasons.length) reasons.push('Matches your usual cuisine');
          }
          if (history.categories.has(categoryName.toLowerCase())) {
            score += 4;
            if (!reasons.length) reasons.push('Matches dishes you have ordered');
          }
          if (history.itemIds.has(item.id)) score -= 12;
        }

        if (orderCount >= 3) reasons.push('Popular on KraveRim');
        if (!reasons.length) reasons.push(restaurant.averageRating >= 4 ? 'Top rated near you' : 'Fresh from the live menu');

        // Recently recommended or ordered items are de-prioritised, not always removed.
        if (seenItemIds.has(item.id)) score -= 7;
        if (history?.recentItemIds.has(item.id)) score -= 5;

        return { item, restaurant, categoryName, orderCount, score, reason: reasons[0] };
      })
      .filter((entry): entry is Candidate => entry !== null)
      .sort((a, b) => b.score - a.score || a.item.price - b.item.price);

    // Diversity: avoid filling the list with one restaurant or duplicate names.
    const picked: Candidate[] = [];
    const perRestaurant = new Map<string, number>();
    const names = new Set<string>();
    for (const candidate of scored) {
      const restaurantId = candidate.restaurant.id;
      const nameKey = candidate.item.name.toLowerCase();
      if (names.has(nameKey)) continue;
      if ((perRestaurant.get(restaurantId) || 0) >= 3) continue;
      picked.push(candidate);
      names.add(nameKey);
      perRestaurant.set(restaurantId, (perRestaurant.get(restaurantId) || 0) + 1);
      if (picked.length >= safeLimit) break;
    }

    // If de-duplication leaves the list short, fill from remaining candidates.
    if (picked.length < safeLimit) {
      for (const candidate of scored) {
        if (picked.includes(candidate)) continue;
        picked.push(candidate);
        if (picked.length >= safeLimit) break;
      }
    }

    const itemMap = new Map(
      (await this.searchService.byMenuItemIds(picked.map((p) => p.item.id))).map((item) => [item.menuItemId, item]),
    );
    const resultItems: AiFoodItem[] = picked
      .map((candidate): AiFoodItem | null => {
        const mapped = itemMap.get(candidate.item.id);
        if (!mapped) return null;
        return { ...mapped, reason: candidate.reason, ...(candidate.orderCount > 0 ? { orderCount: candidate.orderCount } : {}) };
      })
      .filter((item): item is AiFoodItem => item !== null)
      .slice(0, safeLimit);

    if (customerId) {
      await this.logRecommendationImpressions(customerId, resultItems);
    }

    return {
      items: resultItems,
      personalized: Boolean(history?.hasHistory),
      message: history?.hasHistory
        ? 'Picked from live menus using your previous orders and favourites.'
        : 'Popular and top-rated dishes from open restaurants around you.',
    };
  }

  private async historySignals(customerId: string) {
    const customerObjectId = new Types.ObjectId(customerId);
    const [orders, favourites] = await Promise.all([
      this.orderModel
        .find({ customerId: customerObjectId, orderStatus: { $nin: ['CANCELLED', 'REJECTED'] } })
        .sort({ createdAt: -1 })
        .limit(30),
      this.favoriteModel.find({ customerId: customerObjectId }),
    ]);
    const favoriteRestaurantIds = new Set(favourites.map((f) => f.restaurantId.toString()));
    const restaurantCounts = new Map<string, number>();
    const itemIds = new Set<string>();
    const recentItemIds = new Set<string>();
    const categoryIds = new Set<string>();
    orders.slice(0, 10).forEach((order) => order.items.forEach((item) => recentItemIds.add(item.menuItemId.toString())));
    orders.forEach((order) => {
      const rid = order.restaurantId.toString();
      restaurantCounts.set(rid, (restaurantCounts.get(rid) || 0) + 1);
      order.items.forEach((item) => itemIds.add(item.menuItemId.toString()));
    });

    const orderedItems = itemIds.size
      ? await this.menuModel.find({ _id: { $in: [...itemIds].map((id) => new Types.ObjectId(id)) } }).populate('categoryId', 'name')
      : [];
    const categories = new Set<string>();
    orderedItems.forEach((item) => {
      const name = String((item.categoryId as any)?.name || '').toLowerCase();
      if (name) categories.add(name);
    });

    const restaurantIds = [...new Set(orders.map((o) => o.restaurantId.toString()))];
    const restaurants = restaurantIds.length
      ? await this.restaurantModel.find({ _id: { $in: restaurantIds.map((id) => new Types.ObjectId(id)) } })
      : [];
    const cuisines = new Set<string>();
    restaurants.forEach((r) => (r.cuisineTypes || []).forEach((c) => cuisines.add(c.toLowerCase())));

    return {
      hasHistory: orders.length > 0 || favourites.length > 0,
      favoriteRestaurantIds,
      restaurantCounts,
      itemIds,
      recentItemIds,
      categories,
      cuisines,
    };
  }

  private async recentImpressionIds(customerId: string): Promise<Set<string>> {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const logs = await this.usageModel
      .find({ userId: new Types.ObjectId(customerId), feature: 'recommendation', createdAt: { $gte: since } })
      .select('itemIds')
      .limit(20);
    const ids = new Set<string>();
    logs.forEach((log) => (log.itemIds || []).forEach((id) => ids.add(id.toString())));
    return ids;
  }

  private async logRecommendationImpressions(customerId: string, items: AiFoodItem[]) {
    try {
      await this.usageModel.create({
        userId: new Types.ObjectId(customerId),
        feature: 'recommendation',
        provider: 'internal',
        model: 'live-menu-scoring',
        success: true,
        itemIds: items.map((item) => new Types.ObjectId(item.menuItemId)),
      });
    } catch {
      /* recommendation impressions are best-effort */
    }
  }
}
