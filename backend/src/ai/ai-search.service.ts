import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MenuItem, MenuItemDocument } from '../menu/schemas/menu-item.schema';
import { Restaurant, RestaurantDocument } from '../restaurants/schemas/restaurant.schema';
import { Order, OrderDocument } from '../orders/schemas/order.schema';
import type { AiFoodItem, AiQuery, AiSearchResult } from './interfaces/ai.interfaces';

@Injectable()
export class AiSearchService {
  constructor(
    @InjectModel(MenuItem.name) private readonly menuModel: Model<MenuItemDocument>,
    @InjectModel(Restaurant.name) private readonly restaurantModel: Model<RestaurantDocument>,
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
  ) {}

  async search(query: AiQuery, options: { limit?: number } = {}): Promise<AiSearchResult> {
    const limit = Math.max(1, Math.min(options.limit ?? 12, 24));
    const restaurantFilter: any = {
      approvalStatus: 'APPROVED',
      isOpen: true,
      isTemporarilyPaused: false,
      deliveryAvailability: true,
    };

    const restaurants = await this.restaurantModel.find(restaurantFilter).limit(300);
    if (!restaurants.length) {
      return this.result([], query, 'No open restaurants are available right now.');
    }
    const restaurantMap = new Map(restaurants.map((r) => [r.id.toString(), r]));
    const restaurantIds = restaurants.map((r) => r._id);

    const itemFilter: any = { restaurantId: { $in: restaurantIds }, isAvailable: true };
    if (query.budget !== undefined) itemFilter.price = { $lte: query.budget };

    const candidates = await this.menuModel
      .find(itemFilter)
      .populate('categoryId', 'name')
      .limit(600);

    const popularity = await this.popularityMap();
    const hasStrongIntent = Boolean(query.categories.length || query.keywords.length);

    const scored = candidates
      .map((item) => {
        const restaurant = restaurantMap.get(item.restaurantId.toString());
        if (!restaurant) return null;
        const categoryName = String((item.categoryId as any)?.name || '');
        const itemText = `${item.name} ${item.description} ${categoryName}`.toLowerCase();
        const restaurantText = `${restaurant.name} ${restaurant.description} ${(restaurant.cuisineTypes || []).join(' ')}`.toLowerCase();
        const count = popularity.get(item.id.toString()) || 0;
        let score = (restaurant.averageRating || 0) * 0.4 + (item.isFeatured ? 1.5 : 0);
        score += Math.min(count, 8) * 0.8;

        const categoryMatched = query.categories.some(
          (category) =>
            itemText.includes(category.toLowerCase()) ||
            item.name.toLowerCase().includes(category.toLowerCase()),
        );
        const keywordMatched = query.keywords.some(
          (keyword) =>
            item.name.toLowerCase().includes(keyword) || itemText.includes(keyword),
        );
        // Dish searches must actually match the craving. Ratings keep items
        // ordered but never let unrelated dishes fill the results.
        if (hasStrongIntent && !categoryMatched && !keywordMatched) return null;

        for (const category of query.categories) {
          const needle = category.toLowerCase();
          if (itemText.includes(needle)) score += 7;
          else if (restaurantText.includes(needle)) score += 2;
        }
        for (const keyword of query.keywords) {
          if (item.name.toLowerCase().includes(keyword)) score += 6;
          else if (itemText.includes(keyword)) score += 3;
          else if (restaurantText.includes(keyword)) score += 1;
        }
        if (query.cuisine && (restaurant.cuisineTypes || []).some((c) => c.toLowerCase() === query.cuisine?.toLowerCase())) score += 3;
        if (query.spice === 'spicy' && /spicy|tikha|teekha|tez|masaledar|mirch|zinger/i.test(itemText)) score += 4;
        if (query.affordable && query.budget !== undefined) score += 1;
        if (query.mealType !== 'any' && itemText.includes(query.mealType)) score += 1;

        return { item, restaurant, categoryName, count, score };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
      .sort((a, b) => b.score - a.score || b.count - a.count || a.item.price - b.item.price)
      .slice(0, limit);

    const items = scored.map(({ item, restaurant, categoryName, count }) =>
      this.toFoodItem(item, restaurant, categoryName, count, query),
    );

    return this.result(items, query, items.length ? '' : this.emptyMessage(query));
  }

  async byMenuItemIds(ids: string[]): Promise<AiFoodItem[]> {
    const valid = ids.filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id));
    if (!valid.length) return [];
    const items = await this.menuModel
      .find({ _id: { $in: valid }, isAvailable: true })
      .populate('categoryId', 'name');
    const restaurants = await this.restaurantModel.find({
      _id: { $in: items.map((i) => i.restaurantId) },
      approvalStatus: 'APPROVED',
      isOpen: true,
      isTemporarilyPaused: false,
    });
    const restaurantMap = new Map(restaurants.map((r) => [r.id.toString(), r]));
    const popularity = await this.popularityMap();
    return items
      .map((item) => {
        const restaurant = restaurantMap.get(item.restaurantId.toString());
        if (!restaurant) return null;
        return this.toFoodItem(
          item,
          restaurant,
          String((item.categoryId as any)?.name || ''),
          popularity.get(item.id.toString()) || 0,
          undefined,
        );
      })
      .filter((item): item is AiFoodItem => Boolean(item));
  }

  async popularItemIds(limit = 50): Promise<Map<string, number>> {
    return this.popularityMap(limit);
  }

  private async popularityMap(limit = 200): Promise<Map<string, number>> {
    const rows = await this.orderModel.aggregate([
      { $match: { orderStatus: { $nin: ['CANCELLED', 'REJECTED'] } } },
      { $unwind: '$items' },
      { $group: { _id: '$items.menuItemId', count: { $sum: '$items.quantity' } } },
      { $sort: { count: -1 } },
      { $limit: limit },
    ]);
    return new Map(rows.map((row) => [String(row._id), Number(row.count) || 0]));
  }

  private toFoodItem(
    item: MenuItemDocument,
    restaurant: RestaurantDocument,
    categoryName: string,
    orderCount: number,
    query?: AiQuery,
  ): AiFoodItem {
    const reasons: string[] = [];
    if (orderCount > 0) reasons.push('popular');
    if (query?.budget !== undefined) reasons.push('within your budget');
    if (query?.categories.some((c) => item.name.toLowerCase().includes(c.toLowerCase()) || categoryName.toLowerCase().includes(c.toLowerCase()))) {
      reasons.push('matches your craving');
    }
    if (query?.spice === 'spicy' && /spicy|tikha|teekha|tez|masaledar|mirch|zinger/i.test(`${item.name} ${item.description}`)) {
      reasons.push('spicy');
    }
    return {
      menuItemId: item.id,
      name: item.name,
      description: item.description,
      price: item.price,
      image: item.image,
      categoryName,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      restaurantSlug: restaurant.slug,
      restaurantMinimumOrder: restaurant.minimumOrderAmount || 0,
      restaurantPreparationTime: restaurant.estimatedPreparationTime || 30,
      cuisineTypes: restaurant.cuisineTypes || [],
      averageRating: restaurant.averageRating || 0,
      totalReviews: restaurant.totalReviews || 0,
      isAvailable: item.isAvailable,
      restaurantIsOpen: restaurant.isOpen && !restaurant.isTemporarilyPaused,
      reason: reasons[0],
      ...(orderCount > 0 ? { orderCount } : {}),
    };
  }

  private result(items: AiFoodItem[], query: AiQuery, message: string): AiSearchResult {
    return {
      items,
      totalCandidates: items.length,
      appliedFilters: {
        budget: query.budget,
        categories: query.categories,
        cuisine: query.cuisine,
        spice: query.spice,
        mealType: query.mealType,
        keywords: query.keywords,
      },
      message,
    };
  }

  private emptyMessage(query: AiQuery): string {
    if (query.budget !== undefined) {
      return `No available dishes matched your request under PKR ${query.budget}. Try a higher budget or a different dish.`;
    }
    return 'No available dishes matched your request. Try a different dish, cuisine, or budget.';
  }
}
