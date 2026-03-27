import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UnauthorizedException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

export type JwtAccessPayload = {
  sub: string;
  role: UserRole;
  sv: number;
  did: string;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('jwt.secret'),
    });
  }

  async validate(payload: JwtAccessPayload) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        role: true,
        sessionVersion: true,
        trustedDeviceId: true,
      },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid session');
    }
    if (user.role !== payload.role) {
      throw new UnauthorizedException('Invalid session');
    }
    if (user.sessionVersion !== payload.sv) {
      throw new UnauthorizedException('Session expired');
    }
    if (user.trustedDeviceId && user.trustedDeviceId !== payload.did) {
      throw new UnauthorizedException('Session invalid for this device');
    }
    return { id: payload.sub, role: payload.role, deviceId: payload.did };
  }
}
