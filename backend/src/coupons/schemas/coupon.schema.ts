import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
export type CouponDocument = HydratedDocument<Coupon>;

export enum DiscountType { PERCENT = 'PERCENT', FIXED = 'FIXED' }

@Schema({ timestamps: true })
export class Coupon {
  @Prop({ required: true, unique: true, uppercase: true, trim: true }) code: string;
  @Prop({ enum: DiscountType, required: true }) discountType: DiscountType;
  @Prop({ required: true, min: 0 }) discountValue: number;
  @Prop({ default: 0 }) minimumOrderAmount: number;
  @Prop({ type: Number, default: null }) maximumDiscount: number | null;
  @Prop({ type: Number, default: null }) usageLimit: number | null;
  @Prop({ default: 0 }) usageCount: number;
  @Prop({ type: Date, required: true }) startDate: Date;
  @Prop({ type: Date, required: true }) expiryDate: Date;
  @Prop({ default: true }) isActive: boolean;
}
export const CouponSchema = SchemaFactory.createForClass(Coupon);
