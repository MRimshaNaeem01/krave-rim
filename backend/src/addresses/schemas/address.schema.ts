import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
export type AddressDocument = HydratedDocument<Address>;

@Schema({ timestamps: true })
export class Address {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true, index: true })
  customerId: Types.ObjectId;
  @Prop({ default: 'Home' }) label: string;
  @Prop({ required: true }) recipientName: string;
  @Prop({ required: true }) phone: string;
  @Prop({ required: true }) addressLine: string;
  @Prop({ required: true }) area: string;
  @Prop({ default: 'Bahawalnagar' }) city: string;
  @Prop({ default: '' }) deliveryInstructions: string;
  @Prop({ type: Number, default: null }) latitude: number | null;
  @Prop({ type: Number, default: null }) longitude: number | null;
  @Prop({ default: false }) isDefault: boolean;
}
export const AddressSchema = SchemaFactory.createForClass(Address);
