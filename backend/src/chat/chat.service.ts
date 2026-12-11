import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { NotificationsGateway } from '../notifications/notifications.gateway';
import { OrdersService } from '../orders/orders.service';
import { User, UserDocument } from '../users/schemas/user.schema';
import { ChatMessage, ChatMessageDocument } from './schemas/chat-message.schema';

type ChatUser = { userId: string; role: string };

@Injectable()
export class ChatService {
  constructor(
    @InjectModel(ChatMessage.name) private model: Model<ChatMessageDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private readonly orders: OrdersService,
    private readonly gateway: NotificationsGateway,
  ) {}

  async list(orderId: string, user: ChatUser) {
    const order = await this.accessibleOrder(orderId, user);
    if (!order.riderId) return [];
    return this.model.find({ orderId: new Types.ObjectId(orderId) }).sort({ createdAt: 1 }).limit(500);
  }

  async send(orderId: string, user: ChatUser, body: string) {
    const order = await this.accessibleOrder(orderId, user);
    if (!order.riderId) {
      throw new BadRequestException('Chat is available once a rider has been assigned');
    }
    const sender = await this.userModel.findById(user.userId);
    const doc = await this.model.create({
      orderId: new Types.ObjectId(orderId),
      senderId: new Types.ObjectId(user.userId),
      senderRole: user.role,
      senderName: sender?.fullName || 'User',
      body: body.trim(),
    });
    this.gateway.emitToUsers(this.participantIds(order), 'chat:message', doc.toObject());
    return doc;
  }

  private async accessibleOrder(orderId: string, user: ChatUser) {
    try {
      return await this.orders.getByIdForUser(orderId, user);
    } catch (err) {
      if (err instanceof NotFoundException || err instanceof ForbiddenException) throw err;
      throw new ForbiddenException('You do not have access to this chat');
    }
  }

  private participantIds(order: any) {
    const ids = new Set<string>();
    const add = (value: any) => {
      if (!value) return;
      if (typeof value === 'string') {
        ids.add(value);
        return;
      }
      const id = value._id?.toString?.() || value.id?.toString?.();
      if (id) ids.add(id);
    };
    add(order.customerId);
    add(order.riderId);
    add(order.restaurantId?.ownerId);
    return [...ids];
  }
}
