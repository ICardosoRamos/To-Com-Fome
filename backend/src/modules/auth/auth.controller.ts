import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { LogoutDto } from './dto/logout.dto';
import { RegisterDto } from './dto/register.dto';
import { RegisterStoreDto } from './dto/register-store.dto';
import { VerifyLoginDeviceDto } from './dto/verify-login-device.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('register')
  @ApiBody({ type: RegisterDto })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Public()
  @Post('login')
  @ApiBody({ type: LoginDto })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Public()
  @Post('register-store')
  @ApiBody({ type: RegisterStoreDto })
  registerStore(@Body() dto: RegisterStoreDto) {
    return this.auth.registerStore(dto);
  }

  @Public()
  @Post('login/verify-device')
  @ApiBody({ type: VerifyLoginDeviceDto })
  verifyDevice(@Body() dto: VerifyLoginDeviceDto) {
    return this.auth.verifyLoginDevice(dto);
  }

  @Post('logout')
  @ApiBearerAuth('access-token')
  @ApiBody({ type: LogoutDto })
  logout(@CurrentUser() user: Express.User, @Body() dto: LogoutDto) {
    return this.auth.logout(user, dto);
  }
}
