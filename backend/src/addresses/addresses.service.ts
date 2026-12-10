import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Address, AddressDocument } from './schemas/address.schema';

@Injectable()
export class AddressesService {
  constructor(@InjectModel(Address.name) private model: Model<AddressDocument>) {}

  async list(customerId: string) {
    return this.model.find({ customerId: new Types.ObjectId(customerId) }).sort({ isDefault: -1, createdAt: -1 });
  }

  async create(customerId: string, dto: any) {
    if (dto.isDefault) await this.model.updateMany({ customerId }, { isDefault: false });
    const count = await this.model.countDocuments({ customerId });
    return this.model.create({ ...dto, customerId, isDefault: dto.isDefault || count === 0 });
  }

  async update(customerId: string, id: string, dto: any) {
    const doc = await this.model.findOne({ _id: id, customerId });
    if (!doc) throw new NotFoundException('Address not found');
    if (dto.isDefault) await this.model.updateMany({ customerId }, { isDefault: false });
    Object.assign(doc, dto);
    await doc.save();
    return doc;
  }

  async remove(customerId: string, id: string) {
    const doc = await this.model.findOneAndDelete({ _id: id, customerId });
    if (!doc) throw new NotFoundException('Address not found');
    return { deleted: true };
  }
}
