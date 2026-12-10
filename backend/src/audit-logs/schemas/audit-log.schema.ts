import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
export type AuditLogDocument = HydratedDocument<AuditLog>;

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class AuditLog {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true }) actorId: Types.ObjectId;
  @Prop({ required: true }) actorRole: string;
  @Prop({ required: true }) action: string;
  @Prop({ required: true }) entityType: string;
  @Prop({ type: String, default: null }) entityId: string | null;
  @Prop({ default: '' }) description: string;
}
export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
