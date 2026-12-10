import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
export type OrderEventDocument = HydratedDocument<OrderEvent>;

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class OrderEvent {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Order', required: true, index: true })
  orderId: Types.ObjectId;
  @Prop({ required: true }) previousStatus: string;
  @Prop({ required: true }) newStatus: string;
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true }) changedBy: Types.ObjectId;
  @Prop({ required: true }) actorRole: string;
  @Prop({ default: '' }) note: string;
}
export const OrderEventSchema = SchemaFactory.createForClass(OrderEvent);
