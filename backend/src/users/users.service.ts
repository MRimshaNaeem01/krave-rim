import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private userModel: Model<UserDocument>) {}

  async findById(id: string) {
    const user = await this.userModel.findById(id);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateProfile(id: string, data: { fullName?: string; phone?: string; profileImage?: string | null }) {
    const user = await this.userModel.findByIdAndUpdate(id, { $set: data }, { new: true });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }
}
