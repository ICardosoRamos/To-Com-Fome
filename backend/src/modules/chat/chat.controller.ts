import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiParam, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CreateChatMessageDto } from './dto/create-chat-message.dto';
import { ChatService } from './chat.service';

@ApiTags('Chat')
@ApiBearerAuth('access-token')
@Controller('orders/:orderId/chat')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get('messages')
  @ApiParam({
    name: 'orderId',
    type: String,
    format: 'uuid',
    description: 'ID do pedido',
  })
  list(
    @Param('orderId', new ParseUUIDPipe()) orderId: string,
    @CurrentUser() user: Express.User,
  ) {
    return this.chat.listMessages(orderId, user);
  }

  @Post('messages')
  @ApiParam({
    name: 'orderId',
    type: String,
    format: 'uuid',
    description: 'ID do pedido',
  })
  @ApiBody({ type: CreateChatMessageDto })
  post(
    @Param('orderId', new ParseUUIDPipe()) orderId: string,
    @CurrentUser() user: Express.User,
    @Body() dto: CreateChatMessageDto,
  ) {
    return this.chat.postMessage(orderId, user, dto);
  }
}
