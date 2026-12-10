import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Coupon, CouponDocument, DiscountType } from './schemas/coupon.schema';

@Injectable()
export class CouponsService {
  constructor(@InjectModel(Coupon.name) private model: Model<CouponDocument>) {}

  async create(dto: any) { return this.model.create({ ...dto, code: dto.code.toUpperCase().trim() }); }
  async list() { return this.model.find().sort({ createdAt: -1 }); }
  async update(id: string, dto: any) {
    if (dto.code) dto.code = dto.code.toUpperCase().trim();
    const doc = await this.model.findByIdAndUpdate(id, dto, { new: true });
    if (!doc) throw new NotFoundException('Coupon not found');
    return doc;
  }
  async remove(id: string) { await this.model.findByIdAndDelete(id); return { deleted: true }; }

  async validate(code: string, subtotal: number) {
    const coupon = await this.model.findOne({ code: code.toUpperCase().trim() });
    const now = new Date();
    if (!coupon || !coupon.isActive) throw new BadRequestException('Invalid coupon');
    if (coupon.startDate > now || coupon.expiryDate < now) throw new BadRequestException('Coupon is expired or not active');
    if (coupon.usageLimit != null && coupon.usageCount >= coupon.usageLimit) throw new BadRequestException('Coupon usage limit reached');
    if (subtotal < (coupon.minimumOrderAmount || 0)) throw new BadRequestException(`Minimum order amount for this coupon is PKR ${coupon.minimumOrderAmount}`);
    let discount = coupon.discountType === DiscountType.PERCENT ? Math.round((subtotal * coupon.discountValue) / 100) : Math.round(coupon.discountValue);
    if (coupon.maximumDiscount != null) discount = Math.min(discount, coupon.maximumDiscount);
    discount = Math.max(0, Math.min(discount, subtotal));
    return { code: coupon.code, discount, discountType: coupon.discountType, discountValue: coupon.discountValue };
  }
}
