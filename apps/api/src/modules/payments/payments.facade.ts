import { Injectable } from "@nestjs/common";
import { PaymentService } from "./application/services/payment.service";

@Injectable()
export class PaymentsFacade {
  constructor(private readonly paymentService: PaymentService) {}

  async listPayments(condominiumId: string, filters?: any) {
    return this.paymentService.listPayments(condominiumId, filters);
  }

  async getPendingDataPayments(condominiumId: string) {
    return this.paymentService.getPendingDataPayments(condominiumId);
  }

  async getPaymentById(id: string) {
    return this.paymentService.getPaymentById(id);
  }
}
