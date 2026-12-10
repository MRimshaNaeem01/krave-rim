import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
export type SettingDocument = HydratedDocument<Setting>;

@Schema({ timestamps: true })
export class Setting {
  @Prop({ required: true, unique: true, default: 'default' }) key: string;
  @Prop({ default: 'KraveRim' }) platformName: string;
  @Prop({ default: 100 }) deliveryFee: number;
  @Prop({ default: 10 }) defaultCommissionPercentage: number;
  @Prop({ default: 0 }) minimumOrderAmount: number;
  @Prop({ type: Number, default: null }) freeDeliveryThreshold: number | null;
  @Prop({ default: '+92-300-0000000' }) supportPhone: string;
  @Prop({ default: 'support@kraverim.local' }) supportEmail: string;
  @Prop({ default: false }) maintenanceMode: boolean;
  @Prop({ default: 80 }) riderEarningPerDelivery: number;
}
export const SettingSchema = SchemaFactory.createForClass(Setting);
