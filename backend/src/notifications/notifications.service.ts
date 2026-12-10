import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Notification, NotificationDocument } from './schemas/notification.schema';
import { NotificationsGateway } from './notifications.gateway';

export type CreateNotificationInput = {
  recipientId: string;
  title: string;
  message: string;
  type: string;
  relatedOrderId?: Types.ObjectId | string | null;
};

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name) private model: Model<NotificationDocument>,
    private readonly gateway: NotificationsGateway,
  ) {}

  async list(userId: string) {
    return this.model.find({ recipientId: new Types.ObjectId(userId) }).sort({ createdAt: -1 }).limit(100);
  }

  async unreadCount(userId: string) {
    return this.model.countDocuments({ recipientId: new Types.ObjectId(userId), isRead: false });
  }

  async create(input: CreateNotificationInput) {
    const doc = await this.model.create({
      recipientId: new Types.ObjectId(input.recipientId),
      title: input.title,
      message: input.message,
      type: input.type,
      relatedOrderId: input.relatedOrderId ? new Types.ObjectId(input.relatedOrderId.toString()) : null,
      isRead: false,
    });
    this.gateway.emitNotification(input.recipientId, doc.toObject());
    await this.emitUnreadCount(input.recipientId);
    return doc;
  }

  async markRead(userId: string, id: string) {
    await this.model.updateOne({ _id: id, recipientId: userId }, { isRead: true });
    await this.emitUnreadCount(userId);
    return { ok: true };
  }

  async markAllRead(userId: string) {
    await this.model.updateMany({ recipientId: userId, isRead: false }, { isRead: true });
    await this.emitUnreadCount(userId);
    return { ok: true };
  }

  private async emitUnreadCount(userId: string) {
    const count = await this.unreadCount(userId);
    this.gateway.emitUnreadCount(userId, count);
  }
}
