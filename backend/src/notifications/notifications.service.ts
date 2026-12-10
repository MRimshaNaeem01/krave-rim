import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Notification, NotificationDocument } from './schemas/notification.schema';

@Injectable()
export class NotificationsService {
  constructor(@InjectModel(Notification.name) private model: Model<NotificationDocument>) {}

  async list(userId: string) {
    return this.model.find({ recipientId: new Types.ObjectId(userId) }).sort({ createdAt: -1 }).limit(100);
  }
  async unreadCount(userId: string) {
    return this.model.countDocuments({ recipientId: new Types.ObjectId(userId), isRead: false });
  }
  async markRead(userId: string, id: string) {
    await this.model.updateOne({ _id: id, recipientId: userId }, { isRead: true });
    return { ok: true };
  }
  async markAllRead(userId: string) {
    await this.model.updateMany({ recipientId: userId, isRead: false }, { isRead: true });
    return { ok: true };
  }
}
