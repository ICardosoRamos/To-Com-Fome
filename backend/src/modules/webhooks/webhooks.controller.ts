import { Body, Controller, Headers, Post } from '@nestjs/common';
import { ApiBody, ApiHeader, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { PaymentWebhookDto } from './dto/payment-webhook.dto';
import { WebhooksService } from './webhooks.service';

@ApiTags('Webhooks')
@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly webhooks: WebhooksService) {}

  /**
   * Exemplo de webhook de pagamento (MOCK). Em produção, valide assinatura do PSP
   * e mapeie `eventId`/`orderId` para o seu modelo.
   */
  @Public()
  @Post('payments/mock')
  @ApiHeader({
    name: 'x-webhook-secret',
    required: true,
    description: 'Segredo do webhook (configurado via PAYMENT_WEBHOOK_SECRET)',
  })
  @ApiBody({ type: PaymentWebhookDto })
  handleMock(
    @Headers('x-webhook-secret') secret: string | undefined,
    @Body() dto: PaymentWebhookDto,
  ) {
    this.webhooks.validateSecret(secret);
    return this.webhooks.handleMockPaymentWebhook(dto);
  }
}
