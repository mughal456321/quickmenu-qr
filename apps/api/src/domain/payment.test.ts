import { describe, expect, it } from "vitest";
import { CASH_AT_COUNTER_MESSAGE, CashAtCounterProvider, getPaymentProvider } from "./payment";

describe("payment extension point (08A-E)", () => {
  it("always reports pay-at-counter and never creates a charge", async () => {
    const result = await new CashAtCounterProvider().createPayment({
      orderId: "order-1",
      restaurantId: "restaurant-1",
      amount: 12.5,
      currency: "PKR",
    });

    expect(result).toEqual({
      method: "cash_at_counter",
      status: "not_required",
      message: CASH_AT_COUNTER_MESSAGE,
      reference: null,
    });
  });

  it("returns not_required for any reference", async () => {
    expect(await getPaymentProvider().getStatus("anything")).toBe("not_required");
  });
});
