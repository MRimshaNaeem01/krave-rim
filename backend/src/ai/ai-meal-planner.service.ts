import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MenuItem, MenuItemDocument } from '../menu/schemas/menu-item.schema';
import { Restaurant, RestaurantDocument } from '../restaurants/schemas/restaurant.schema';
import { Setting, SettingDocument } from '../settings/schemas/setting.schema';
import { DeliveryZone, DeliveryZoneDocument } from '../settings/schemas/delivery-zone.schema';
import { Coupon, CouponDocument, DiscountType } from '../coupons/schemas/coupon.schema';
import { Address, AddressDocument } from '../addresses/schemas/address.schema';
import { AiLanguageService } from './ai-language.service';
import { buildBudgetCombos, PlannerCombo, PlannerMenuItem } from './ai-meal-planner.util';
import type { AiLanguage, AiMealPlan, AiMealPlannerResult, AiMealType } from './interfaces/ai.interfaces';

export interface MealPlannerRequirements {
  budget: number;
  people: number;
  mealType: AiMealType;
  preference?: string;
  cuisine?: string;
  couponCode?: string;
  language?: AiLanguage;
}

@Injectable()
export class AiMealPlannerService {
  constructor(
    @InjectModel(MenuItem.name) private readonly menuModel: Model<MenuItemDocument>,
    @InjectModel(Restaurant.name) private readonly restaurantModel: Model<RestaurantDocument>,
    @InjectModel(Setting.name) private readonly settingModel: Model<SettingDocument>,
    @InjectModel(DeliveryZone.name) private readonly zoneModel: Model<DeliveryZoneDocument>,
    @InjectModel(Coupon.name) private readonly couponModel: Model<CouponDocument>,
    @InjectModel(Address.name) private readonly addressModel: Model<AddressDocument>,
    private readonly language: AiLanguageService,
  ) {}

  async plan(customerId: string | undefined, requirements: MealPlannerRequirements): Promise<AiMealPlannerResult> {
    const budget = Math.round(requirements.budget);
    const people = Math.floor(requirements.people);
    if (!Number.isFinite(budget) || budget < 100 || budget > 100000) {
      throw new BadRequestException('Budget must be between PKR 100 and PKR 100,000');
    }
    if (!Number.isFinite(people) || people < 1 || people > 20) {
      throw new BadRequestException('People must be between 1 and 20');
    }

    const settings = await this.getSettings();
    const deliveryContext = await this.deliveryContext(customerId, settings);
    const coupon = await this.resolveCoupon(requirements.couponCode);

    const restaurantFilter: any = {
      approvalStatus: 'APPROVED',
      isOpen: true,
      isTemporarilyPaused: false,
      deliveryAvailability: true,
    };
    if (requirements.cuisine) restaurantFilter.cuisineTypes = requirements.cuisine;
    const restaurants = await this.restaurantModel.find(restaurantFilter);
    if (!restaurants.length) {
      return this.emptyResult(requirements, 'No open restaurants are available for these preferences.');
    }

    const items = await this.menuModel
      .find({
        restaurantId: { $in: restaurants.map((r) => r._id) },
        isAvailable: true,
        price: { $gt: 0, $lte: budget },
      })
      .populate('categoryId', 'name')
      .limit(800);

    const itemsByRestaurant = new Map<string, PlannerMenuItem[]>();
    for (const item of items) {
      const restaurantId = item.restaurantId.toString();
      const mapped: PlannerMenuItem = {
        menuItemId: item.id,
        name: item.name,
        price: item.price,
        image: item.image,
        categoryName: String((item.categoryId as any)?.name || ''),
        description: item.description,
      };
      const list = itemsByRestaurant.get(restaurantId) || [];
      list.push(mapped);
      itemsByRestaurant.set(restaurantId, list);
    }

    const feasible: AiMealPlan[] = [];
    const alternatives: AiMealPlan[] = [];

    for (const restaurant of restaurants) {
      const restaurantItems = itemsByRestaurant.get(restaurant.id) || [];
      if (!restaurantItems.length) continue;
      const combos = buildBudgetCombos(restaurantItems, people, budget, {
        preference: requirements.preference,
        mealType: requirements.mealType,
      });
      if (!combos.length) continue;

      const evaluated = combos
        .map((combo) => this.evaluateCombo(combo, restaurant, requirements, budget, people, settings, deliveryContext, coupon))
        .filter((plan): plan is AiMealPlan => Boolean(plan))
        .sort((a, b) => {
          if (a.feasible !== b.feasible) return a.feasible ? -1 : 1;
          if (b.peopleCovered !== a.peopleCovered) return b.peopleCovered - a.peopleCovered;
          if (b.averageRating !== a.averageRating) return b.averageRating - a.averageRating;
          if (a.total !== b.total) return a.total - b.total;
          return b.items.length - a.items.length;
        });

      const bestFeasible = evaluated.find((plan) => plan.feasible);
      if (bestFeasible) feasible.push(bestFeasible);
      else if (evaluated.length) alternatives.push(evaluated[0]);
    }

    feasible.sort((a, b) => {
      if (b.peopleCovered !== a.peopleCovered) return b.peopleCovered - a.peopleCovered;
      if (b.averageRating !== a.averageRating) return b.averageRating - a.averageRating;
      return a.total - b.total;
    });
    alternatives.sort((a, b) => {
      if (b.peopleCovered !== a.peopleCovered) return b.peopleCovered - a.peopleCovered;
      return a.total - b.total;
    });

    const result: AiMealPlannerResult = {
      plans: feasible.slice(0, 3),
      alternatives: alternatives.slice(0, 3),
      message: '',
      language: requirements.language || 'en',
      requirements: {
        budget,
        people,
        mealType: requirements.mealType,
        preference: requirements.preference,
        cuisine: requirements.cuisine,
      },
    };
    if (!result.plans.length && result.alternatives.length) {
      result.message = 'No complete meal fits this budget, but these smaller combinations do.';
    } else if (!result.plans.length) {
      result.message = 'No available menu combination fits this budget right now.';
    }
    result.message = `${result.message} ${this.language.mealPlanReply(result)}`.trim();
    return result;
  }

  private evaluateCombo(
    combo: PlannerCombo,
    restaurant: RestaurantDocument,
    requirements: MealPlannerRequirements,
    budget: number,
    people: number,
    settings: SettingDocument,
    deliveryContext: { fee: number; usedZone: boolean },
    coupon: CouponDocument | null,
  ): AiMealPlan | null {
    const subtotal = combo.subtotal;
    const discount = this.couponDiscount(coupon, subtotal);
    let deliveryFee = deliveryContext.fee;
    if (settings.freeDeliveryThreshold != null && subtotal >= settings.freeDeliveryThreshold) deliveryFee = 0;
    const total = Math.max(0, subtotal - discount + deliveryFee);
    if (total > budget) return null;

    const minimumOrder = restaurant.minimumOrderAmount || 0;
    const meetsMinimum = subtotal >= minimumOrder;
    const coversPeople = combo.peopleCovered >= people;
    const feasible = meetsMinimum && coversPeople;
    const notes: string[] = [];

    if (!coversPeople) notes.push(`This combination covers ${combo.peopleCovered} of ${people} people within your budget.`);
    if (!meetsMinimum) {
      notes.push(`This restaurant needs a minimum order of PKR ${minimumOrder}; add PKR ${minimumOrder - subtotal} more.`);
    }
    if (coupon) {
      if (discount > 0) notes.push(`Coupon ${coupon.code} applied to this estimate.`);
      else notes.push(`Coupon ${coupon.code} needs a subtotal of at least PKR ${coupon.minimumOrderAmount || 0}, so it is not applied here.`);
    }
    if (!deliveryContext.usedZone) notes.push('Delivery fee uses the platform default because no delivery zone matched your address.');
    notes.push('Final prices, discounts, delivery fees and totals are calculated by KraveRim at checkout.');

    return {
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      restaurantSlug: restaurant.slug,
      restaurantMinimumOrder: minimumOrder,
      restaurantPreparationTime: restaurant.estimatedPreparationTime || 30,
      averageRating: restaurant.averageRating || 0,
      items: combo.items,
      subtotal,
      discount,
      deliveryFee,
      total,
      remainingBudget: budget - total,
      people,
      peopleCovered: combo.peopleCovered,
      mealType: requirements.mealType,
      feasible,
      couponCode: discount > 0 && coupon ? coupon.code : null,
      notes,
    };
  }

  private couponDiscount(coupon: CouponDocument | null, subtotal: number): number {
    if (!coupon) return 0;
    if (subtotal < (coupon.minimumOrderAmount || 0)) return 0;
    let discount =
      coupon.discountType === DiscountType.PERCENT
        ? Math.round((subtotal * coupon.discountValue) / 100)
        : Math.round(coupon.discountValue);
    if (coupon.maximumDiscount != null) discount = Math.min(discount, coupon.maximumDiscount);
    return Math.max(0, Math.min(discount, subtotal));
  }

  private async resolveCoupon(code?: string): Promise<CouponDocument | null> {
    if (!code?.trim()) return null;
    const coupon = await this.couponModel.findOne({ code: code.toUpperCase().trim() });
    const now = new Date();
    if (!coupon || !coupon.isActive) throw new BadRequestException('Invalid coupon');
    if (coupon.startDate > now || coupon.expiryDate < now) throw new BadRequestException('Coupon is expired or not active');
    if (coupon.usageLimit != null && coupon.usageCount >= coupon.usageLimit) throw new BadRequestException('Coupon usage limit reached');
    return coupon;
  }

  private async getSettings(): Promise<SettingDocument> {
    let settings = await this.settingModel.findOne({ key: 'default' });
    if (!settings) settings = await this.settingModel.create({ key: 'default' });
    return settings;
  }

  private async deliveryContext(customerId: string | undefined, settings: SettingDocument) {
    let fee = settings.deliveryFee ?? 0;
    let usedZone = false;
    if (customerId && Types.ObjectId.isValid(customerId)) {
      const address = await this.addressModel
        .findOne({ customerId: new Types.ObjectId(customerId) })
        .sort({ isDefault: -1, createdAt: -1 });
      if (address) {
        const zone = await this.zoneModel.findOne({
          isActive: true,
          city: address.city,
          areas: { $in: [address.area] },
        });
        if (zone) {
          fee = zone.deliveryFee;
          usedZone = true;
        }
      }
    }
    return { fee, usedZone };
  }

  private emptyResult(requirements: MealPlannerRequirements, message: string): AiMealPlannerResult {
    return {
      plans: [],
      alternatives: [],
      message,
      language: requirements.language || 'en',
      requirements: {
        budget: requirements.budget,
        people: requirements.people,
        mealType: requirements.mealType,
        preference: requirements.preference,
        cuisine: requirements.cuisine,
      },
    };
  }
}
