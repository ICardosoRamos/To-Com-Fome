import { Controller, Get } from '@nestjs/common';
import { Public } from './common/decorators/public.decorator';

@Controller()
export class AppController {
  @Public()
  @Get()
  root() {
    return {
      service: 'to-com-fome-api',
      version: '0.1.0',
      docs: 'OpenAPI planned — see docs/README in monorepo',
    };
  }
}
