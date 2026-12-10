import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Setting, SettingSchema } from './schemas/setting.schema';
import { DeliveryZone, DeliveryZoneSchema } from './schemas/delivery-zone.schema';
import { SettingsService } from './settings.service';
import { SettingsController } from './settings.controller';

@Module({
  imports: [MongooseModule.forFeature([{ name: Setting.name, schema: SettingSchema }, { name: DeliveryZone.name, schema: DeliveryZoneSchema }])],
  providers: [SettingsService],
  controllers: [SettingsController],
  exports: [SettingsService, MongooseModule],
})
export class SettingsModule {}
