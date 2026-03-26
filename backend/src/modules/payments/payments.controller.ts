import {
  Controller,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiParam, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { MockPaymentsGuard } from '../../common/guards/mock-payments.guard';
import { PaymentsService } from './payments.service';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  /** Confirma pagamento no provedor MOCK (substituir por redirect/webhook real). */
  @Public()
  @UseGuards(MockPaymentsGuard)
  @Post('orders/:orderId/mock-confirm')
  @ApiParam({
    name: 'orderId',
    type: String,
    format: 'uuid',
    description: 'ID do pedido',
  })
  mockConfirm(@Param('orderId', new ParseUUIDPipe()) orderId: string) {
    return this.payments.confirmMockPayment(orderId);
  }
}
