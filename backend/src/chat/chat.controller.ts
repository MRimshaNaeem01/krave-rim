import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/utils/roles.enum';
import { ChatService } from './chat.service';

class SendMessageDto {
  @IsString()
  @Length(1, 1000)
  body: string;
}

@ApiTags('Order chat')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('orders/:orderId/chat')
export class ChatController {
  constructor(private readonly service: ChatService) {}

  @Get('messages')
  @Roles(Role.CUSTOMER, Role.RESTAURANT, Role.RIDER, Role.ADMIN)
  @ApiOperation({ summary: 'List chat messages for an order' })
  async list(@Param('orderId') orderId: string, @CurrentUser() user: any) {
    return { message: 'Messages fetched', data: await this.service.list(orderId, user) };
  }

  @Post('messages')
  @Roles(Role.CUSTOMER, Role.RESTAURANT, Role.RIDER, Role.ADMIN)
  @ApiOperation({ summary: 'Send a chat message for an order' })
  async send(@Param('orderId') orderId: string, @CurrentUser() user: any, @Body() dto: SendMessageDto) {
    return { message: 'Message sent', data: await this.service.send(orderId, user, dto.body) };
  }
}
