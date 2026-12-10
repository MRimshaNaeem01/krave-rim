import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
export type DeliveryZoneDocument = HydratedDocument<DeliveryZone>;

@Schema({ timestamps: true })
export class DeliveryZone {
  @Prop({ required: true }) name: string;
  @Prop({ default: 'Bahawalnagar' }) city: string;
  @Prop({ type: [String], default: [] }) areas: string[];
  @Prop({ required: true, min: 0 }) deliveryFee: number;
  @Prop({ default: true }) isActive: boolean;
}
export const DeliveryZoneSchema = SchemaFactory.createForClass(DeliveryZone);
