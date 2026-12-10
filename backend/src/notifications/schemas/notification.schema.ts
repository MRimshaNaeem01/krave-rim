import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
export type NotificationDocument = HydratedDocument<Notification>;

@Schema({ timestamps: true })
export class Notification {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true, index: true }) recipientId: Types.ObjectId;
  @Prop({ required: true }) title: string;
  @Prop({ required: true }) message: string;
  @Prop({ required: true }) type: string;
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Order', default: null }) relatedOrderId: Types.ObjectId | null;
  @Prop({ default: false, index: true }) isRead: boolean;
}
export const NotificationSchema = SchemaFactory.createForClass(Notification);
