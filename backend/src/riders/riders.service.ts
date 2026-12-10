import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as argon2 from 'argon2';
import { RiderProfile, RiderProfileDocument } from './schemas/rider-profile.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { Role } from '../common/utils/roles.enum';

@Injectable()
export class RidersService {
  constructor(
    @InjectModel(RiderProfile.name) private riderModel: Model<RiderProfileDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  async createRider(dto: any) {
    const existing = await this.userModel.findOne({ email: dto.email.toLowerCase() });
    if (existing) throw new BadRequestException('Email already registered');
    const passwordHash = await argon2.hash(dto.password);
    const user = await this.userModel.create({
      fullName: dto.fullName,
      email: dto.email.toLowerCase(),
      phone: dto.phone,
      passwordHash,
      role: Role.RIDER,
      isActive: true,
      isVerified: true,
    });
    const profile = await this.riderModel.create({
      userId: user._id,
      phone: dto.phone,
      vehicleType: dto.vehicleType || 'Bike',
      vehicleNumber: dto.vehicleNumber || '',
      isAvailable: true,
      isActive: true,
    });
    return { user: { id: user.id, fullName: user.fullName, email: user.email, phone: user.phone, role: user.role }, profile };
  }

  async list() {
    return this.riderModel.find().populate('userId', 'fullName email phone isActive').sort({ createdAt: -1 });
  }

  async getMe(userId: string) {
    const profile = await this.riderModel.findOne({ userId: new Types.ObjectId(userId) }).populate('userId', 'fullName email phone');
    if (!profile) throw new NotFoundException('Rider profile not found');
    return profile;
  }

  async updateAvailability(userId: string, isAvailable: boolean) {
    const profile = await this.riderModel.findOneAndUpdate({ userId }, { isAvailable }, { new: true });
    if (!profile) throw new NotFoundException('Rider profile not found');
    return profile;
  }

  async adminUpdate(riderProfileId: string, dto: any) {
    const profile = await this.riderModel.findById(riderProfileId);
    if (!profile) throw new NotFoundException('Rider profile not found');
    if (dto.isActive !== undefined) { profile.isActive = dto.isActive; await this.userModel.findByIdAndUpdate(profile.userId, { isActive: dto.isActive }); }
    if (dto.isAvailable !== undefined) profile.isAvailable = dto.isAvailable;
    if (dto.vehicleType !== undefined) profile.vehicleType = dto.vehicleType;
    if (dto.vehicleNumber !== undefined) profile.vehicleNumber = dto.vehicleNumber;
    await profile.save();
    return profile;
  }
}
