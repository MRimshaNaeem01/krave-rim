import { Body, Controller, Delete, Get, Post, Query, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../common/guards/optional-jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/utils/roles.enum';
import { AiChatService } from './ai-chat.service';
import { AiService } from './ai.service';
import { AiMealPlannerService } from './ai-meal-planner.service';
import { AiReorderService } from './ai-reorder.service';
import { AiRecommendationService } from './ai-recommendation.service';
import { AiMenuDescriptionService } from './ai-menu-description.service';
import { AiProviderService } from './ai-provider.service';
import { AiChatDto } from './dto/ai-chat.dto';
import { AiFoodSearchDto } from './dto/ai-food-search.dto';
import { AiMealPlannerDto } from './dto/ai-meal-planner.dto';
import { AiReorderPreviewDto } from './dto/ai-reorder.dto';
import { AiRecommendationQueryDto } from './dto/ai-recommendation.dto';
import { AiApplyMenuDescriptionDto, AiMenuDescriptionDto } from './dto/ai-menu-description.dto';
import type { AiLanguage } from './interfaces/ai.interfaces';

@ApiTags('AI')
@Controller('ai')
@Throttle({ default: { limit: 20, ttl: 60000 } })
export class AiController {
  constructor(
    private readonly chatService: AiChatService,
    private readonly aiService: AiService,
    private readonly mealPlanner: AiMealPlannerService,
    private readonly reorderService: AiReorderService,
    private readonly recommendationService: AiRecommendationService,
    private readonly menuDescription: AiMenuDescriptionService,
    private readonly provider: AiProviderService,
  ) {}

  @Get('status')
  @UseGuards(ThrottlerGuard)
  @ApiOperation({
    summary: 'Check AI feature availability',
    description: 'Public capability check. API keys are never returned. Features work with a deterministic fallback when no provider is configured.',
  })
  @ApiResponse({ status: 200, description: 'AI provider capability flags', schema: { example: { success: true, message: 'AI status fetched', data: { providerConfigured: false, provider: 'none', model: 'gpt-4o-mini', features: ['chat', 'food-search', 'meal-planner', 'recommendations', 'reorder', 'menu-description'] } } } })
  status() {
    return {
      message: 'AI status fetched',
      data: {
        providerConfigured: this.provider.enabled,
        provider: this.provider.providerName,
        model: this.provider.modelName,
        features: ['chat', 'food-search', 'meal-planner', 'recommendations', 'reorder', 'menu-description'],
      },
    };
  }

  @Post('chat')
  @UseGuards(ThrottlerGuard, JwtAuthGuard, RolesGuard)
  @Roles(Role.CUSTOMER)
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'KraveMate AI food assistant chat',
    description:
      'Understands English, Urdu and Roman Urdu. Extracts budget, people, meal type, cuisine and dish filters, then searches live MongoDB menu data. AI never receives database write access and never sets prices. Chat history is persisted for the authenticated customer.',
  })
  @ApiResponse({ status: 201, description: 'Assistant reply grounded in live menu results', schema: { example: { success: true, message: 'KraveMate reply', data: { reply: 'I found 2 available Burgers options under PKR 700...', language: 'en', intent: 'food-search', query: { budget: 700, categories: ['Burgers'] }, items: [{ menuItemId: '...', name: 'Classic Beef Burger', price: 450, restaurantName: 'Burger Barn (Demo)', isAvailable: true }], suggestions: ['Dinner for two under Rs. 1,500'], usedProvider: false } } } })
  @ApiBadRequestResponse({ description: 'Message is empty or longer than 500 characters' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token' })
  @ApiForbiddenResponse({ description: 'Only customers can use KraveMate' })
  async chat(@CurrentUser('userId') userId: string, @Body() dto: AiChatDto) {
    const language = dto.language && dto.language !== 'auto' ? (dto.language as AiLanguage) : undefined;
    return { message: 'KraveMate reply', data: await this.chatService.chat(userId, dto.message, language) };
  }

  @Post('food-search')
  @UseGuards(ThrottlerGuard, JwtAuthGuard, RolesGuard)
  @Roles(Role.CUSTOMER)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Multilingual natural-language food search',
    description: 'Converts English, Urdu or Roman Urdu text into validated filters and returns only available items from approved, open restaurants.',
  })
  @ApiResponse({ status: 201, description: 'Matching live menu items', schema: { example: { success: true, message: 'Food search results', data: { reply: 'I found 3 available Biryani options...', language: 'roman-ur', items: [{ name: 'Chicken Biryani', price: 350, restaurantName: 'Biryani House (Demo)', averageRating: 4.5 }] } } } })
  @ApiBadRequestResponse({ description: 'Invalid query or filters' })
  async foodSearch(@Body() dto: AiFoodSearchDto) {
    return { message: 'Food search results', data: await this.aiService.foodSearch(dto) };
  }

  @Post('meal-planner')
  @UseGuards(ThrottlerGuard, JwtAuthGuard, RolesGuard)
  @Roles(Role.CUSTOMER)
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Smart budget meal finder',
    description:
      'Builds meal combinations from live menu prices for a budget and group size. Delivery fee is estimated using the customer default address zone. Final checkout totals remain authoritative in the orders module.',
  })
  @ApiResponse({ status: 201, description: 'Feasible plans and alternatives', schema: { example: { success: true, message: 'Meal plans generated', data: { plans: [{ restaurantName: 'Spice Garden (Demo)', items: [{ name: 'Chicken Tikka', price: 450, quantity: 2 }], subtotal: 900, discount: 0, deliveryFee: 80, total: 980, remainingBudget: 520, peopleCovered: 2, feasible: true }], alternatives: [] } } } })
  @ApiBadRequestResponse({ description: 'Budget, people, coupon or preferences are invalid' })
  async mealPlannerEndpoint(@CurrentUser('userId') userId: string, @Body() dto: AiMealPlannerDto) {
    return {
      message: 'Meal plans generated',
      data: await this.mealPlanner.plan(userId, {
        budget: dto.budget,
        people: dto.people,
        mealType: dto.mealType || 'dinner',
        preference: dto.preference,
        cuisine: dto.cuisine,
        couponCode: dto.couponCode,
        language: dto.language || 'en',
      }),
    };
  }

  @Get('recommendations')
  @UseGuards(ThrottlerGuard, OptionalJwtAuthGuard)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: 'Personalized live-menu recommendations',
    description:
      'Anonymous visitors get popular, top-rated available items. Signed-in customers also get preferences from their real order history and favourites. Recent recommendations are de-prioritised; popularity comes from real order counts only.',
  })
  @ApiResponse({ status: 200, description: 'Recommended available menu items', schema: { example: { success: true, message: 'Recommendations fetched', data: { personalized: true, items: [{ name: 'Chicken Biryani', price: 350, reason: 'Because you ordered from Biryani House (Demo)', orderCount: 4 }] } } } })
  async recommendations(@CurrentUser() user: { userId?: string } | undefined, @Query() query: AiRecommendationQueryDto) {
    return {
      message: 'Recommendations fetched',
      data: await this.recommendationService.recommendations(user?.userId, query.limit ?? 10),
    };
  }

  @Get('reorder-history')
  @UseGuards(ThrottlerGuard, JwtAuthGuard, RolesGuard)
  @Roles(Role.CUSTOMER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Previous orders prepared for reorder',
    description: 'Returns the authenticated customer previous orders with current menu availability and current prices. Nothing is added to the cart or ordered automatically.',
  })
  @ApiResponse({ status: 200, description: 'Reorderable previous orders' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid access token' })
  async reorderHistory(@CurrentUser('userId') userId: string) {
    return { message: 'Reorder history fetched', data: await this.reorderService.history(userId) };
  }

  @Post('reorder')
  @UseGuards(ThrottlerGuard, JwtAuthGuard, RolesGuard)
  @Roles(Role.CUSTOMER)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Preview a previous order for reorder',
    description:
      'Checks current availability, current prices, restaurant open status and minimum order. Returns a cart-ready preview only; the customer must review and checkout manually. No order is created.',
  })
  @ApiResponse({ status: 201, description: 'Current reorder preview', schema: { example: { success: true, message: 'Reorder preview ready', data: { orderNumber: 'KR-2026-0005', canReorder: true, availableSubtotal: 700, deliveryFee: 80, estimatedTotal: 780, items: [{ name: 'Chicken Tikka', previousPrice: 450, currentPrice: 450, isAvailable: true, quantity: 1 }], unavailableItems: [] } } } })
  @ApiBadRequestResponse({ description: 'Invalid order ID' })
  @ApiNotFoundResponse({ description: 'Order not found or does not belong to this customer' })
  async reorder(@CurrentUser('userId') userId: string, @Body() dto: AiReorderPreviewDto) {
    return { message: 'Reorder preview ready', data: await this.reorderService.preview(userId, dto.orderId, dto.itemIds) };
  }

  @Get('chat/history')
  @UseGuards(ThrottlerGuard, JwtAuthGuard, RolesGuard)
  @Roles(Role.CUSTOMER)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get my KraveMate chat history' })
  @ApiResponse({ status: 200, description: 'Last 60 KraveMate messages' })
  async history(@CurrentUser('userId') userId: string) {
    return { message: 'Chat history fetched', data: await this.chatService.history(userId) };
  }

  @Delete('chat/history')
  @UseGuards(ThrottlerGuard, JwtAuthGuard, RolesGuard)
  @Roles(Role.CUSTOMER)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Clear my KraveMate chat history' })
  @ApiResponse({ status: 200, description: 'Chat history cleared' })
  async clearHistory(@CurrentUser('userId') userId: string) {
    return { message: 'Chat history cleared', data: await this.chatService.clearHistory(userId) };
  }

  @Post('menu-description')
  @UseGuards(ThrottlerGuard, JwtAuthGuard, RolesGuard)
  @Roles(Role.RESTAURANT)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Generate AI menu descriptions (restaurant owner)',
    description:
      'Generates short and detailed descriptions in English, Urdu or Roman Urdu using only owner-provided facts. Restaurant ownership is enforced. Nothing is saved until the owner calls the apply endpoint after reviewing.',
  })
  @ApiResponse({ status: 201, description: 'Generated variants for review', schema: { example: { success: true, message: 'Description generated', data: { itemName: 'Chicken Karahi (Half)', language: 'en', usedProvider: false, variants: [{ style: 'short', text: 'Chicken Karahi (Half) — Karahi from Spice Garden (Demo).' }, { style: 'detailed', text: '...' }], disclaimer: 'Generated only from the details you provided...' } } } })
  @ApiForbiddenResponse({ description: 'No owner restaurant profile or menu item does not belong to this restaurant' })
  @ApiNotFoundResponse({ description: 'Menu item not found' })
  async generateDescription(@CurrentUser('userId') userId: string, @Body() dto: AiMenuDescriptionDto) {
    return {
      message: 'Description generated',
      data: await this.menuDescription.generate(userId, { menuItemId: dto.menuItemId, language: dto.language, details: dto.details }),
    };
  }

  @Post('menu-description/apply')
  @UseGuards(ThrottlerGuard, JwtAuthGuard, RolesGuard)
  @Roles(Role.RESTAURANT)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Save a reviewed menu description (restaurant owner)',
    description: 'Requires explicit owner confirmation and re-checks restaurant ownership before saving through the existing menu service.',
  })
  @ApiResponse({ status: 201, description: 'Description saved on the menu item' })
  @ApiForbiddenResponse({ description: 'No owner restaurant profile or menu item does not belong to this restaurant' })
  @ApiNotFoundResponse({ description: 'Menu item not found' })
  async applyDescription(@CurrentUser('userId') userId: string, @Body() dto: AiApplyMenuDescriptionDto) {
    return {
      message: 'Description saved',
      data: await this.menuDescription.applyDescription(userId, dto.menuItemId, dto.description),
    };
  }
}
