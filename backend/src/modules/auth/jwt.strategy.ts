import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UserRole } from '@prisma/client';
import { sameRoles } from '../../common/auth/user-roles';
import { PrismaService } from '../../prisma/prisma.service';

export type JwtAccessPayload = {
  sub: string;
  roles: UserRole[];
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
    if (!payload.roles?.length) {
      throw new UnauthorizedException('Invalid session');
    }
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        roles: true,
        sessionVersion: true,
        trustedDeviceId: true,
      },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid session');
    }
    if (!sameRoles(user.roles, payload.roles)) {
      throw new UnauthorizedException('Invalid session');
    }
    if (user.sessionVersion !== payload.sv) {
      throw new UnauthorizedException('Session expired');
    }
    if (user.trustedDeviceId && user.trustedDeviceId !== payload.did) {
      throw new UnauthorizedException('Session invalid for this device');
    }
    return {
      id: payload.sub,
      roles: payload.roles,
      deviceId: payload.did,
    };
  }
}
