import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
export type OrderDocument = HydratedDocument<Order>;

export enum OrderStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  PREPARING = 'PREPARING',
  READY_FOR_PICKUP = 'READY_FOR_PICKUP',
  OUT_FOR_DELIVERY = 'OUT_FOR_DELIVERY',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
  REJECTED = 'REJECTED',
}

export enum PaymentMethod { COD = 'COD' }
export enum PaymentStatus { PENDING = 'PENDING', PAID = 'PAID', FAILED = 'FAILED' }

@Schema({ _id: false })
class OrderItem {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'MenuItem', required: true }) menuItemId: Types.ObjectId;
  @Prop({ required: true }) name: string;
  @Prop({ required: true }) price: number;
  @Prop({ required: true }) quantity: number;
  @Prop({ type: String, default: null }) image: string | null;
  @Prop({ required: true }) lineTotal: number;
}

@Schema({ _id: false })
class AddressSnapshot {
  @Prop() label: string;
  @Prop() recipientName: string;
  @Prop() phone: string;
  @Prop() addressLine: string;
  @Prop() area: string;
  @Prop() city: string;
  @Prop() deliveryInstructions: string;
}

@Schema({ _id: false })
class RestaurantSnapshot {
  @Prop() name: string;
  @Prop() phone: string;
  @Prop() address: string;
  @Prop() slug: string;
}

@Schema({ timestamps: true })
export class Order {
  @Prop({ required: true, unique: true, index: true }) orderNumber: string;
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true, index: true }) customerId: Types.ObjectId;
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Restaurant', required: true, index: true }) restaurantId: Types.ObjectId;
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', default: null, index: true }) riderId: Types.ObjectId | null;
  @Prop({ type: [OrderItem], required: true }) items: OrderItem[];
  @Prop({ required: true }) subtotal: number;
  @Prop({ default: 0 }) discount: number;
  @Prop({ required: true }) deliveryFee: number;
  @Prop({ required: true }) totalAmount: number;
  @Prop({ enum: PaymentMethod, default: PaymentMethod.COD }) paymentMethod: PaymentMethod;
  @Prop({ enum: PaymentStatus, default: PaymentStatus.PENDING }) paymentStatus: PaymentStatus;
  @Prop({ enum: OrderStatus, default: OrderStatus.PENDING, index: true }) orderStatus: OrderStatus;
  @Prop({ type: AddressSnapshot, required: true }) deliveryAddressSnapshot: AddressSnapshot;
  @Prop({ type: RestaurantSnapshot, required: true }) restaurantSnapshot: RestaurantSnapshot;
  @Prop({ default: '' }) customerNotes: string;
  @Prop({ default: '' }) rejectionReason: string;
  @Prop({ default: '' }) cancellationReason: string;
  @Prop({ type: Date, default: null }) estimatedDeliveryTime: Date | null;
  @Prop({ default: 0 }) commissionPercentage: number;
  @Prop({ default: 0 }) platformCommission: number;
  @Prop({ default: 0 }) restaurantEarnings: number;
  @Prop({ default: 0 }) riderEarning: number;
  @Prop({ type: String, default: null }) couponCode: string | null;
}
export const OrderSchema = SchemaFactory.createForClass(Order);
OrderSchema.index({ createdAt: -1 });
