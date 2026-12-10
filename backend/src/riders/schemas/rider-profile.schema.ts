import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
export type RiderProfileDocument = HydratedDocument<RiderProfile>;

@Schema({ timestamps: true })
export class RiderProfile {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true, unique: true, index: true })
  userId: Types.ObjectId;
  @Prop({ required: true }) phone: string;
  @Prop({ default: 'Bike' }) vehicleType: string;
  @Prop({ default: '' }) vehicleNumber: string;
  @Prop({ default: true }) isAvailable: boolean;
  @Prop({ default: true }) isActive: boolean;
  @Prop({ default: 0 }) totalDeliveries: number;
  @Prop({ default: 0 }) totalEarnings: number;
}
export const RiderProfileSchema = SchemaFactory.createForClass(RiderProfile);
