import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
export type MenuItemDocument = HydratedDocument<MenuItem>;

@Schema({ timestamps: true })
export class MenuItem {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Restaurant', required: true, index: true })
  restaurantId: Types.ObjectId;
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Category', required: true, index: true })
  categoryId: Types.ObjectId;
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ default: '' }) description: string;
  @Prop({ required: true, min: 0 }) price: number;
  @Prop({ type: String, default: null }) image: string | null;
  @Prop({ default: true }) isAvailable: boolean;
  @Prop({ default: 15 }) preparationTime: number;
  @Prop({ default: false }) isFeatured: boolean;
}
export const MenuItemSchema = SchemaFactory.createForClass(MenuItem);
MenuItemSchema.index({ restaurantId: 1, isAvailable: 1 });
MenuItemSchema.index({ name: 'text', description: 'text' });
