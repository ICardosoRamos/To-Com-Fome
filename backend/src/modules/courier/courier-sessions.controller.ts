import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CourierSessionsService } from './courier-sessions.service';
import { StartCourierSessionDto } from './dto/start-courier-session.dto';

@ApiTags('Courier Sessions')
@ApiBearerAuth('access-token')
@Controller('courier/sessions')
export class CourierSessionsController {
  constructor(private readonly sessions: CourierSessionsService) {}

  @Get('current')
  current(@CurrentUser() user: Express.User) {
    return this.sessions.current(user.id, user.roles);
  }

  @Post()
  @ApiBody({ type: StartCourierSessionDto })
  start(
    @CurrentUser() user: Express.User,
    @Body() dto: StartCourierSessionDto,
  ) {
    return this.sessions.startSession(user.id, user.roles, dto);
  }

  @Post('end')
  end(@CurrentUser() user: Express.User) {
    return this.sessions.endCurrent(user.id, user.roles);
  }
}
