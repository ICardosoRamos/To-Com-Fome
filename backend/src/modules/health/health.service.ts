import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class HealthService {
  constructor(private readonly config: ConfigService) {}

  live() {
    return {
      status: 'ok',
      env: this.config.get<string>('env'),
      uptimeSec: Math.round(process.uptime()),
    };
  }

  ready() {
    return { status: 'ready' };
  }
}
