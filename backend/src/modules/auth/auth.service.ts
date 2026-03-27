import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { LoginVerificationPurpose, UserRole } from '@prisma/client';
import { createHash, randomInt } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { CartService } from '../cart/cart.service';
import { LoginDto } from './dto/login.dto';
import { LogoutDto } from './dto/logout.dto';
import { RegisterDto } from './dto/register.dto';
import { VerifyLoginDeviceDto } from './dto/verify-login-device.dto';
import { JwtAccessPayload } from './jwt.strategy';
import { LoginMailerService } from './login-mailer.service';

const BCRYPT_ROUNDS = 12;
const LOGIN_CODE_EXP_MINUTES = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly mailer: LoginMailerService,
    private readonly cart: CartService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const role = dto.role ?? UserRole.CUSTOMER;

    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash,
        fullName: dto.fullName,
        phone: dto.phone,
        role,
      },
      select: {
        id: true,
        email: true,
        role: true,
        fullName: true,
        createdAt: true,
      },
    });

    if (role === UserRole.COURIER) {
      await this.prisma.courierProfile.create({
        data: { userId: user.id },
      });
    }

    const accessToken = await this.issueSessionToken(user.id, user.role, {
      deviceId: `bootstrap:${user.id}`,
      deviceLabel: 'bootstrap-device',
    });
    return { user, accessToken };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.role !== UserRole.CUSTOMER) {
      const accessToken = await this.issueSessionToken(user.id, user.role, dto);
      return {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          fullName: user.fullName,
        },
        accessToken,
      };
    }

    if (!user.trustedDeviceId || user.trustedDeviceId === dto.deviceId) {
      const accessToken = await this.issueSessionToken(user.id, user.role, dto);
      return {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          fullName: user.fullName,
        },
        accessToken,
      };
    }

    const verification = await this.createLoginVerificationCode(
      user.id,
      dto.deviceId,
    );
    await this.mailer.sendDeviceVerificationCode(user.email, verification.code);
    return {
      requiresDeviceVerification: true,
      verificationId: verification.id,
      message: 'Verification code sent to your email',
    };
  }

  async verifyLoginDevice(dto: VerifyLoginDeviceDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid verification request');
    }

    const record = await this.prisma.loginVerification.findFirst({
      where: {
        id: dto.verificationId,
        userId: user.id,
        purpose: LoginVerificationPurpose.LOGIN_NEW_DEVICE,
        consumedAt: null,
      },
    });
    if (!record) {
      throw new NotFoundException('Verification not found');
    }
    if (record.deviceId !== dto.deviceId) {
      throw new ForbiddenException('Verification is bound to another device');
    }
    if (record.expiresAt <= new Date()) {
      throw new BadRequestException('Verification code expired');
    }

    const providedHash = this.hashCode(dto.code);
    if (providedHash !== record.codeHash) {
      throw new UnauthorizedException('Invalid verification code');
    }

    await this.prisma.loginVerification.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });

    const accessToken = await this.issueSessionToken(user.id, user.role, {
      deviceId: dto.deviceId,
      deviceLabel: dto.deviceLabel,
    });
    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
      },
      accessToken,
    };
  }

  async logout(user: Express.User, dto: LogoutDto) {
    if (dto.deviceId !== user.deviceId) {
      throw new ForbiddenException('Device mismatch');
    }
    await this.cart.clearByUserId(user.id);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { sessionVersion: { increment: 1 } },
    });
    return { loggedOut: true, deviceId: dto.deviceId };
  }

  private signAccessToken(
    userId: string,
    role: UserRole,
    sessionVersion: number,
    deviceId: string,
  ) {
    const payload: JwtAccessPayload = {
      sub: userId,
      role,
      sv: sessionVersion,
      did: deviceId,
    };
    return this.jwt.signAsync(payload);
  }

  private async issueSessionToken(
    userId: string,
    role: UserRole,
    input: Pick<LoginDto, 'deviceId' | 'deviceLabel'>,
  ) {
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        trustedDeviceId: input.deviceId,
        trustedDeviceLabel: input.deviceLabel,
        sessionVersion: { increment: 1 },
      },
      select: { sessionVersion: true },
    });
    return this.signAccessToken(
      userId,
      role,
      updated.sessionVersion,
      input.deviceId,
    );
  }

  private async createLoginVerificationCode(userId: string, deviceId: string) {
    const code = randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + LOGIN_CODE_EXP_MINUTES * 60_000);
    const record = await this.prisma.loginVerification.create({
      data: {
        userId,
        purpose: LoginVerificationPurpose.LOGIN_NEW_DEVICE,
        deviceId,
        codeHash: this.hashCode(code),
        expiresAt,
      },
      select: { id: true },
    });
    return { id: record.id, code };
  }

  private hashCode(code: string) {
    const secret = this.config.getOrThrow<string>('security.loginCodeSecret');
    return createHash('sha256').update(`${secret}:${code}`).digest('hex');
  }
}
