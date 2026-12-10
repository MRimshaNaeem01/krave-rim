import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
export type CategoryDocument = HydratedDocument<Category>;

@Schema({ timestamps: true })
export class Category {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Restaurant', required: true, index: true })
  restaurantId: Types.ObjectId;
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ default: '' }) description: string;
  @Prop({ type: String, default: null }) image: string | null;
  @Prop({ default: 0 }) displayOrder: number;
  @Prop({ default: true }) isActive: boolean;
}
export const CategorySchema = SchemaFactory.createForClass(Category);
CategorySchema.index({ restaurantId: 1, name: 1 });
