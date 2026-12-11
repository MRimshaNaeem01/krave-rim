import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: { origin: true, credentials: true } })
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async handleConnection(client: Socket) {
    const token = this.extractToken(client);
    if (!token) {
      client.disconnect(true);
      return;
    }
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string }>(token, {
        secret: this.config.get<string>('JWT_ACCESS_SECRET', 'change-me-access-secret'),
      });
      client.data.userId = payload.sub;
      await client.join(this.room(payload.sub));
    } catch {
      client.disconnect(true);
    }
  }

  handleDisconnect(_client: Socket) {
    // Socket.IO removes the socket from its rooms automatically.
  }

  emitNotification(userId: string, notification: unknown) {
    this.server?.to(this.room(userId)).emit('notification', notification);
  }

  emitUnreadCount(userId: string, count: number) {
    this.server?.to(this.room(userId)).emit('notifications:unread', { count });
  }

  emitToUsers(userIds: string[], event: string, payload: unknown) {
    for (const userId of new Set(userIds.filter(Boolean))) {
      this.server?.to(this.room(userId)).emit(event, payload);
    }
  }

  private room(userId: string) {
    return `user:${userId}`;
  }

  private extractToken(client: Socket) {
    const authToken = client.handshake.auth?.token;
    if (typeof authToken === 'string' && authToken) return authToken;
    const header = client.handshake.headers.authorization;
    if (typeof header === 'string') return header.replace(/^Bearer\s+/i, '');
    return undefined;
  }
}
