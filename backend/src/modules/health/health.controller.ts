import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { HealthService } from './health.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthService,
    private readonly prisma: PrismaService,
  ) {}

  @Public()
  @Get()
  @ApiOkResponse({ description: 'Health check (live).' })
  live() {
    return this.health.live();
  }

  @Public()
  @Get('ready')
  @ApiOkResponse({ description: 'Health check (ready).' })
  async ready() {
    await this.prisma.$queryRaw`SELECT 1`;
    return this.health.ready();
  }
}
