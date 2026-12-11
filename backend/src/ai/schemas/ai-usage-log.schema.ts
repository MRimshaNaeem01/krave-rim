import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export type AiUsageLogDocument = HydratedDocument<AiUsageLog>;

/**
 * Lightweight observability for AI calls. It also powers recommendation
 * de-duplication so the same dish is not shown repeatedly.
 */
@Schema({ timestamps: true })
export class AiUsageLog {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', default: null, index: true })
  userId: Types.ObjectId | null;

  @Prop({ required: true, index: true })
  feature: string;

  @Prop({ default: '' }) provider: string;
  @Prop({ default: '' }) model: string;
  @Prop({ default: true }) success: boolean;
  @Prop({ default: 0 }) durationMs: number;
  @Prop({ default: 0 }) promptChars: number;
  @Prop({ default: 0 }) responseChars: number;
  @Prop({ default: '' }) error: string;
  @Prop({ type: [{ type: SchemaTypes.ObjectId, ref: 'MenuItem' }], default: [] })
  itemIds: Types.ObjectId[];
}

export const AiUsageLogSchema = SchemaFactory.createForClass(AiUsageLog);
AiUsageLogSchema.index({ userId: 1, feature: 1, createdAt: -1 });
AiUsageLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });
