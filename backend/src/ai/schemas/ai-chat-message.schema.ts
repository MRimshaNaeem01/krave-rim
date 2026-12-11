import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import type { AiIntent, AiLanguage } from '../interfaces/ai.interfaces';

export type AiChatMessageDocument = HydratedDocument<AiChatMessage>;

@Schema({ _id: false })
export class AiChatItemSnapshot {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'MenuItem', required: true }) menuItemId: Types.ObjectId;
  @Prop({ required: true }) name: string;
  @Prop({ required: true }) price: number;
  @Prop({ type: String, default: null }) image: string | null;
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Restaurant', required: true }) restaurantId: Types.ObjectId;
  @Prop({ required: true }) restaurantName: string;
  @Prop({ required: true }) restaurantSlug: string;
  @Prop({ default: 0 }) restaurantMinimumOrder: number;
}

@Schema({ timestamps: true })
export class AiChatMessage {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true, enum: ['user', 'assistant'] })
  role: 'user' | 'assistant';

  @Prop({ required: true, maxlength: 4000 })
  content: string;

  @Prop({ default: 'en' })
  language: AiLanguage;

  @Prop({ default: 'food-search' })
  intent: AiIntent;

  @Prop({ type: [AiChatItemSnapshot], default: [] })
  items: AiChatItemSnapshot[];
}

export const AiChatMessageSchema = SchemaFactory.createForClass(AiChatMessage);
AiChatMessageSchema.index({ userId: 1, createdAt: -1 });
