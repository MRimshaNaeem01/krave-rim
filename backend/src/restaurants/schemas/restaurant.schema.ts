import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export type RestaurantDocument = HydratedDocument<Restaurant>;

export enum ApprovalStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  SUSPENDED = 'SUSPENDED',
}

@Schema({ _id: false })
class OpeningHour {
  @Prop({ required: true }) day: string;
  @Prop({ required: true }) open: string;
  @Prop({ required: true }) close: string;
  @Prop({ default: false }) isClosed: boolean;
}

@Schema({ timestamps: true })
export class Restaurant {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true, index: true })
  ownerId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  slug: string;

  @Prop({ default: '' })
  description: string;

  @Prop({ type: String, default: null }) logo: string | null;
  @Prop({ type: String, default: null }) coverImage: string | null;

  @Prop({ type: [String], default: [] })
  cuisineTypes: string[];

  @Prop({ default: '' }) address: string;
  @Prop({ default: '' }) phone: string;

  @Prop({ type: [OpeningHour], default: [] })
  openingHours: OpeningHour[];

  @Prop({ default: 0 }) averageRating: number;
  @Prop({ default: 0 }) totalReviews: number;
  @Prop({ default: 0 }) minimumOrderAmount: number;
  @Prop({ default: 30 }) estimatedPreparationTime: number;

  @Prop({ default: true }) deliveryAvailability: boolean;
  @Prop({ default: true }) isOpen: boolean;
  @Prop({ default: false }) isTemporarilyPaused: boolean;

  @Prop({ enum: ApprovalStatus, default: ApprovalStatus.PENDING, index: true })
  approvalStatus: ApprovalStatus;

  @Prop({ default: 10 }) commissionPercentage: number;
}

export const RestaurantSchema = SchemaFactory.createForClass(Restaurant);
RestaurantSchema.index({ name: 'text', description: 'text', cuisineTypes: 'text' });
RestaurantSchema.index({ approvalStatus: 1, isOpen: 1 });
