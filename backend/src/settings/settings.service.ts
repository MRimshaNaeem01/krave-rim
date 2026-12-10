import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Setting, SettingDocument } from './schemas/setting.schema';
import { DeliveryZone, DeliveryZoneDocument } from './schemas/delivery-zone.schema';

@Injectable()
export class SettingsService {
  constructor(
    @InjectModel(Setting.name) private settingModel: Model<SettingDocument>,
    @InjectModel(DeliveryZone.name) private zoneModel: Model<DeliveryZoneDocument>,
  ) {}

  async getSettings() {
    let s = await this.settingModel.findOne({ key: 'default' });
    if (!s) s = await this.settingModel.create({ key: 'default' });
    return s;
  }

  async updateSettings(dto: any) {
    const s = await this.getSettings();
    const allowed = ['platformName','deliveryFee','defaultCommissionPercentage','minimumOrderAmount','freeDeliveryThreshold','supportPhone','supportEmail','maintenanceMode','riderEarningPerDelivery'];
    for (const k of allowed) if (dto[k] !== undefined) (s as any)[k] = dto[k];
    await s.save();
    return s;
  }

  async listZones() { return this.zoneModel.find().sort({ name: 1 }); }
  async createZone(dto: any) { return this.zoneModel.create(dto); }
  async updateZone(id: string, dto: any) { return this.zoneModel.findByIdAndUpdate(id, dto, { new: true }); }
  async deleteZone(id: string) { await this.zoneModel.findByIdAndDelete(id); return { deleted: true }; }
}
