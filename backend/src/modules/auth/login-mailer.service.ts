import { Injectable, Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class LoginMailerService {
  private readonly logger = new Logger(LoginMailerService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly mailer: MailerService,
  ) {}

  async sendDeviceVerificationCode(to: string, code: string) {
    const host = this.config.get<string>('mail.host');
    const user = this.config.get<string>('mail.user');
    const pass = this.config.get<string>('mail.pass');
    if (!host || !user || !pass) {
      this.logger.warn(
        `SMTP not configured; login code for ${to}: ${code} (dev-only fallback)`,
      );
      return;
    }

    await this.mailer.sendMail({
      to,
      subject: 'Codigo para validar novo dispositivo',
      text: `Seu codigo para confirmar login em novo dispositivo e: ${code}. Este codigo expira em 10 minutos.`,
    });
  }
}
