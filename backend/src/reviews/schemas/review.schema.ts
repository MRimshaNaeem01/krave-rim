import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
export type ReviewDocument = HydratedDocument<Review>;

@Schema({ timestamps: true })
export class Review {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true, index: true }) customerId: Types.ObjectId;
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Restaurant', required: true, index: true }) restaurantId: Types.ObjectId;
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Order', required: true, unique: true }) orderId: Types.ObjectId;
  @Prop({ required: true, min: 1, max: 5 }) rating: number;
  @Prop({ default: '' }) comment: string;
  @Prop({ default: true }) isVisible: boolean;
}
export const ReviewSchema = SchemaFactory.createForClass(Review);
