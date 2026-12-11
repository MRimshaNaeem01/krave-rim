import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MenuItem, MenuItemDocument } from '../menu/schemas/menu-item.schema';
import { Restaurant, RestaurantDocument } from '../restaurants/schemas/restaurant.schema';
import { MenuService } from '../menu/menu.service';
import { AiProviderService } from './ai-provider.service';
import { MENU_DESCRIPTION_SYSTEM_PROMPT } from './prompts/ai.prompts';
import type { AiLanguage, AiMenuDescriptionResult, AiMenuDescriptionVariant } from './interfaces/ai.interfaces';

export interface MenuDescriptionRequest {
  menuItemId: string;
  language: AiLanguage;
  details?: string;
}

const FORBIDDEN_CLAIMS =
  /\b(gluten|allergen|allergens|calorie|calories|protein|vitamins?|organic|sugar[- ]free|fat[- ]free|keto|healthy|nutritional|award[- ]winning|best[- ]selling)\b|pkr\s*\d|rs\.?\s*\d/i;

@Injectable()
export class AiMenuDescriptionService {
  constructor(
    @InjectModel(MenuItem.name) private readonly menuModel: Model<MenuItemDocument>,
    @InjectModel(Restaurant.name) private readonly restaurantModel: Model<RestaurantDocument>,
    private readonly menuService: MenuService,
    private readonly provider: AiProviderService,
  ) {}

  async generate(ownerId: string, request: MenuDescriptionRequest): Promise<AiMenuDescriptionResult> {
    const { item, restaurant, categoryName } = await this.getOwnedItem(ownerId, request.menuItemId);
    const details = (request.details || '').trim().slice(0, 500);
    const fallback = this.fallbackVariants(item, restaurant, categoryName, request.language, details);

    let variants = fallback;
    let usedProvider = false;
    if (this.provider.enabled) {
      const result = await this.provider.completeJson<{ variants?: { style?: string; text?: string }[] }>({
        feature: 'menu-description',
        userId: ownerId,
        maxTokens: 500,
        temperature: 0.5,
        system: MENU_DESCRIPTION_SYSTEM_PROMPT,
        user: [
          `Language: ${this.languageLabel(request.language)}`,
          `Item name: ${item.name}`,
          `Category: ${categoryName || 'Not provided'}`,
          `Restaurant: ${restaurant.name}`,
          `Existing description: ${item.description || 'Not provided'}`,
          `Owner notes: ${details || 'Not provided'}`,
          'Write one short description (under 220 characters) and one detailed description (under 650 characters).',
        ].join('\n'),
      });

      if (result?.variants?.length) {
        const generated = result.variants
          .map((variant) => {
            const style = variant.style === 'detailed' ? 'detailed' : 'short';
            const text = String(variant.text || '').replace(/\s+/g, ' ').trim();
            if (text.length < 5 || text.length > 900) return null;
            if (FORBIDDEN_CLAIMS.test(text)) return null;
            return { style, text } satisfies AiMenuDescriptionVariant;
          })
          .filter((variant): variant is AiMenuDescriptionVariant => Boolean(variant));
        const short = generated.find((variant) => variant.style === 'short');
        const detailed = generated.find((variant) => variant.style === 'detailed');
        if (short || detailed) {
          usedProvider = true;
          variants = [
            short || fallback.find((variant) => variant.style === 'short')!,
            detailed || fallback.find((variant) => variant.style === 'detailed')!,
          ];
        }
      }
    }

    return {
      menuItemId: item.id,
      itemName: item.name,
      language: request.language,
      variants,
      usedProvider,
      disclaimer: 'Generated only from the details you provided. Review and edit before saving. No ingredients, allergens or nutrition claims were added.',
    };
  }

  async applyDescription(ownerId: string, menuItemId: string, description: string) {
    const text = description.replace(/\s+/g, ' ').trim();
    if (text.length < 5 || text.length > 1000) {
      throw new ForbiddenException('Description must be between 5 and 1000 characters');
    }
    await this.getOwnedItem(ownerId, menuItemId);
    return this.menuService.update(ownerId, menuItemId, { description: text });
  }

  private async getOwnedItem(ownerId: string, menuItemId: string) {
    if (!Types.ObjectId.isValid(menuItemId)) throw new NotFoundException('Menu item not found');
    const restaurant = await this.restaurantModel.findOne({ ownerId: new Types.ObjectId(ownerId) });
    if (!restaurant) throw new ForbiddenException('Restaurant profile not found');
    const item = await this.menuModel
      .findOne({ _id: new Types.ObjectId(menuItemId), restaurantId: restaurant._id })
      .populate('categoryId', 'name');
    if (!item) throw new NotFoundException('Menu item not found for your restaurant');
    return { item, restaurant, categoryName: String((item.categoryId as any)?.name || '') };
  }

  private fallbackVariants(
    item: MenuItemDocument,
    restaurant: RestaurantDocument,
    categoryName: string,
    language: AiLanguage,
    details: string,
  ): AiMenuDescriptionVariant[] {
    const category = categoryName || '';
    const shortDetail = details ? ` ${details}` : '';
    if (language === 'ur') {
      return [
        { style: 'short', text: `${item.name} — ${restaurant.name} کی ${category || 'مینو'} پیشکش۔${shortDetail}`.trim() },
        {
          style: 'detailed',
          text: `${item.name} ${restaurant.name} کے مینو میں ${category || 'آئٹم'} کے طور پر شامل ہے۔${item.description ? ` ${item.description}` : ''}${shortDetail} اجزاء اور الرجی کی معلومات کے لیے براہِ کرم ریسٹورنٹ سے رابطہ کریں۔`.replace(/\s+/g, ' ').trim(),
        },
      ];
    }
    if (language === 'roman-ur') {
      return [
        { style: 'short', text: `${item.name} — ${restaurant.name} ki ${category || 'menu'} offering.${shortDetail}`.trim() },
        {
          style: 'detailed',
          text: `${item.name} ${restaurant.name} ke menu mein ${category || 'item'} ke tor par shamil hai.${item.description ? ` ${item.description}` : ''}${shortDetail} Ingredients aur allergen details ke liye restaurant se rabta karein.`.replace(/\s+/g, ' ').trim(),
        },
      ];
    }
    return [
      { style: 'short', text: `${item.name} — ${category ? `${category} from ` : 'From '}${restaurant.name}.${shortDetail}`.trim() },
      {
        style: 'detailed',
        text: `${item.name} is ${category ? `a ${category} item` : 'an item'} at ${restaurant.name}.${item.description ? ` ${item.description}` : ''}${shortDetail} Please contact the restaurant directly for ingredient and allergen details.`.replace(/\s+/g, ' ').trim(),
      },
    ];
  }

  private languageLabel(language: AiLanguage) {
    if (language === 'ur') return 'Urdu script';
    if (language === 'roman-ur') return 'Roman Urdu';
    return 'English';
  }
}
