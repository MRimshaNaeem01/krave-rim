import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AiChatMessage, AiChatMessageDocument } from './schemas/ai-chat-message.schema';
import { AiNluService } from './ai-nlu.service';
import { AiProviderService } from './ai-provider.service';
import { AiSearchService } from './ai-search.service';
import { AiMealPlannerService } from './ai-meal-planner.service';
import { AiReorderService } from './ai-reorder.service';
import { AiRecommendationService } from './ai-recommendation.service';
import { AiLanguageService } from './ai-language.service';
import { FOOD_FILTER_SYSTEM_PROMPT } from './prompts/ai.prompts';
import type { AiChatResult, AiLanguage, AiQuery } from './interfaces/ai.interfaces';

@Injectable()
export class AiChatService {
  constructor(
    @InjectModel(AiChatMessage.name) private readonly chatModel: Model<AiChatMessageDocument>,
    private readonly nlu: AiNluService,
    private readonly provider: AiProviderService,
    private readonly search: AiSearchService,
    private readonly mealPlanner: AiMealPlannerService,
    private readonly reorder: AiReorderService,
    private readonly recommendations: AiRecommendationService,
    private readonly language: AiLanguageService,
  ) {}

  async chat(customerId: string, message: string, forcedLanguage?: AiLanguage): Promise<AiChatResult> {
    const parsed = this.nlu.parse(message);
    let query = parsed;
    let usedProvider = false;

    if (this.provider.enabled && !['greeting', 'help', 'reorder'].includes(parsed.intent)) {
      const extracted = await this.provider.completeJson<Record<string, unknown>>({
        feature: 'chat-nlu',
        userId: customerId,
        maxTokens: 220,
        temperature: 0,
        system: [
          FOOD_FILTER_SYSTEM_PROMPT,
        ].join(' '),
        user: message,
      });
      if (extracted) {
        query = this.nlu.mergeProviderFilters(parsed, extracted);
        usedProvider = true;
      }
    }

    if (forcedLanguage) query = { ...query, language: forcedLanguage };

    let reply = '';
    let items: AiChatResult['items'] = [];
    let mealPlan: AiChatResult['mealPlan'];
    let reorderResult: AiChatResult['reorder'];

    if (query.intent === 'greeting') {
      reply = this.language.greeting(query.language);
    } else if (query.intent === 'help') {
      reply = this.language.help(query.language);
    } else if (query.intent === 'reorder') {
      const history = await this.reorder.history(customerId);
      if (!history.orders.length) {
        reply =
          query.language === 'ur'
            ? 'آپ کا کوئی پچھلا آرڈر موجود نہیں ہے۔'
            : query.language === 'roman-ur'
              ? 'Aap ka koi pichla order mojood nahi hai.'
              : 'You do not have any previous orders yet.';
      } else {
        const orderNumberMatch = query.normalized.match(/kr[-\s]?\d{4}[-\s]?\d+/i);
        const requested = orderNumberMatch
          ? history.orders.find((order) => order.orderNumber.toLowerCase().replace(/\s/g, '') === orderNumberMatch[0].toLowerCase().replace(/\s/g, ''))
          : undefined;
        const preview = requested || history.orders.find((order) => order.canReorder) || history.orders[0];
        reorderResult = preview;
        reply = this.language.reorderReply(preview, query.language);
        const ids = preview.items.filter((item) => item.isAvailable).map((item) => item.menuItemId);
        items = await this.search.byMenuItemIds(ids);
      }
    } else if (query.intent === 'meal-plan' && query.budget !== undefined && query.people !== undefined) {
      mealPlan = await this.mealPlanner.plan(customerId, {
        budget: query.budget,
        people: query.people,
        mealType: query.mealType,
        cuisine: query.cuisine,
        language: query.language,
      });
      reply = this.language.mealPlanReply(mealPlan);
      const firstPlan = mealPlan.plans[0];
      if (firstPlan) {
        items = await this.search.byMenuItemIds(firstPlan.items.map((item) => item.menuItemId));
      }
    } else if (
      query.intent === 'recommendation' &&
      !query.budget &&
      !query.categories.length &&
      !query.cuisine &&
      !query.keywords.length
    ) {
      const recommendation = await this.recommendations.recommendations(customerId, 8);
      items = recommendation.items;
      const labels = query.language === 'ur' ? 'آپ کے لیے' : query.language === 'roman-ur' ? 'Aap ke liye' : 'For you';
      reply = items.length
        ? `${labels}: ${items.slice(0, 4).map((item) => item.name).join(', ')}. ${recommendation.message}`
        : recommendation.message;
    } else {
      const result = await this.search.search(query, { limit: 10 });
      items = result.items;
      reply = this.language.searchReply(query, result);
    }

    const suggestions = this.language.suggestions(query.language);
    await this.save(customerId, [
      { role: 'user', content: message, language: query.language, intent: query.intent, items: [] },
      { role: 'assistant', content: reply, language: query.language, intent: query.intent, items: items.slice(0, 6) },
    ]);

    return { reply, language: query.language, intent: query.intent, query, items, mealPlan, reorder: reorderResult, suggestions, usedProvider };
  }

  async history(customerId: string) {
    const messages = await this.chatModel.find({ userId: new Types.ObjectId(customerId) }).sort({ createdAt: 1 }).limit(60);
    return messages.map((message) => {
      const object = message.toObject() as any;
      return {
        _id: message.id,
        role: message.role,
        content: message.content,
        language: message.language,
        intent: message.intent,
        items: (object.items || []).map((item: any) => ({
          menuItemId: String(item.menuItemId),
          name: item.name,
          price: item.price,
          image: item.image,
          restaurantId: String(item.restaurantId),
          restaurantName: item.restaurantName,
          restaurantSlug: item.restaurantSlug,
          restaurantMinimumOrder: item.restaurantMinimumOrder || 0,
        })),
        createdAt: (message as any).createdAt,
      };
    });
  }

  async clearHistory(customerId: string) {
    const result = await this.chatModel.deleteMany({ userId: new Types.ObjectId(customerId) });
    return { deleted: result.deletedCount || 0 };
  }

  private async save(
    customerId: string,
    messages: { role: 'user' | 'assistant'; content: string; language: AiLanguage; intent: AiQuery['intent']; items: AiChatResult['items'] }[],
  ) {
    try {
      await this.chatModel.insertMany(
        messages.map((message) => ({
          userId: new Types.ObjectId(customerId),
          role: message.role,
          content: message.content.slice(0, 4000),
          language: message.language,
          intent: message.intent,
          items: message.items.slice(0, 6).map((item) => ({
            menuItemId: new Types.ObjectId(item.menuItemId),
            name: item.name,
            price: item.price,
            image: item.image,
            restaurantId: new Types.ObjectId(item.restaurantId),
            restaurantName: item.restaurantName,
            restaurantSlug: item.restaurantSlug,
            restaurantMinimumOrder: item.restaurantMinimumOrder,
          })),
        })),
      );
    } catch {
      /* Chat history is best-effort; the assistant response must still be returned. */
    }
  }
}
