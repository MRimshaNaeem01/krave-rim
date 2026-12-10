import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Delivery, DeliverySchema } from './schemas/delivery.schema';
@Module({ imports: [MongooseModule.forFeature([{ name: Delivery.name, schema: DeliverySchema }])], exports: [MongooseModule] })
export class DeliveriesModule {}
