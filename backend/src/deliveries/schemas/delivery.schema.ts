import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
export type DeliveryDocument = HydratedDocument<Delivery>;

export enum DeliveryStatus {
  ASSIGNED = 'ASSIGNED',
  PICKED_UP = 'PICKED_UP',
  OUT_FOR_DELIVERY = 'OUT_FOR_DELIVERY',
  DELIVERED = 'DELIVERED',
  FAILED = 'FAILED',
}

@Schema({ timestamps: true })
export class Delivery {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Order', required: true, unique: true, index: true })
  orderId: Types.ObjectId;
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true, index: true })
  riderId: Types.ObjectId;
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true })
  assignedBy: Types.ObjectId;
  @Prop({ type: Date, default: Date.now }) assignedAt: Date;
  @Prop({ type: Date, default: null }) pickedUpAt: Date | null;
  @Prop({ type: Date, default: null }) deliveredAt: Date | null;
  @Prop({ enum: DeliveryStatus, default: DeliveryStatus.ASSIGNED })
  deliveryStatus: DeliveryStatus;
  @Prop({ default: '' }) deliveryNotes: string;
}
export const DeliverySchema = SchemaFactory.createForClass(Delivery);
