/**
 * Payment extension point (08A Part E).
 *
 * Online payment is out of scope for this project (SRS section 1.2): customers
 * pay at the counter. The interface exists so a real gateway can be added
 * without changing the order flow. `docs/adr/payment-extension.md` explains how.
 */

export interface PaymentRequest {
  orderId: string;
  restaurantId: string;
  amount: number;
  currency: string;
}

export type PaymentStatus = "pending" | "paid" | "failed" | "not_required";

export interface PaymentResult {
  method: string;
  status: PaymentStatus;
  /** Shown to the customer in the cart and on the order status page. */
  message: string;
  reference: string | null;
}

export interface PaymentProvider {
  readonly name: string;
  createPayment(request: PaymentRequest): Promise<PaymentResult>;
  getStatus(reference: string): Promise<PaymentStatus>;
}

/** The only provider this project ships: nothing to charge, pay at the counter. */
export class CashAtCounterProvider implements PaymentProvider {
  readonly name = "cash_at_counter";

  async createPayment(_request: PaymentRequest): Promise<PaymentResult> {
    return {
      method: this.name,
      status: "not_required",
      message: "Payment is handled at the counter.",
      reference: null,
    };
  }

  async getStatus(_reference: string): Promise<PaymentStatus> {
    return "not_required";
  }
}

export const CASH_AT_COUNTER_MESSAGE = "Payment is handled at the counter.";

const provider: PaymentProvider = new CashAtCounterProvider();

export function getPaymentProvider(): PaymentProvider {
  return provider;
}
