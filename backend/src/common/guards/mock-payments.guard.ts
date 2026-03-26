import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Observable } from 'rxjs';

/** Bloqueia rotas de pagamento mock fora de development/test. */
@Injectable()
export class MockPaymentsGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    void context;
    const env = this.config.get<string>('env', 'development');
    if (env === 'production') {
      throw new ForbiddenException('Mock payment endpoints are disabled');
    }
    return true;
  }
}
