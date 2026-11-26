# ADR: payment gateway extension point

**Status:** accepted
**Date:** 2026-11-21
**Context:** 08A Part E, SRS section 1.2

## Decision

Online payment is **out of scope** for QuickMenu QR. Customers scan the table QR
code, order from their phone, and pay at the counter. The code ships a
`PaymentProvider` interface (`apps/api/src/domain/payment.ts`) with a single
implementation, `CashAtCounterProvider`, which reports
`status: "not_required"` and never contacts a payment gateway.

## Why an interface at all

The order state machine (`new -> preparing -> ready -> served`) and the kitchen
screen do not depend on payment. Adding a gateway later must not require touching
them, so the only coupling is this interface.

## How a real gateway would plug in

1. Implement `PaymentProvider`:

   ```ts
   export class StripeProvider implements PaymentProvider {
     readonly name = "stripe";
     async createPayment(request: PaymentRequest): Promise<PaymentResult> { /* ... */ }
     async getStatus(reference: string): Promise<PaymentStatus> { /* ... */ }
   }
   ```

2. Select it in `getPaymentProvider()` from an environment variable
   (`PAYMENT_PROVIDER=stripe`), the same way `TRANSLATION_PROVIDER` selects a
   translation adapter. Keys stay server-side.

3. Add the webhook route **outside** the normal auth middleware, verify the
   provider's signature, then move the order through the existing status machine
   inside one transaction. Never trust an amount sent by the browser.

4. Record the provider reference on the order, and add a `payment_status` column
   in a new migration. Do not reuse `order_status`.

5. Keep `CashAtCounterProvider` as the default so development, tests, and the
   demo never need network access or credentials.

## Consequences

- No PCI scope, no gateway keys, no webhooks to operate.
- The cart shows a fixed note: “Payment is handled at the counter.”
- A future gateway is additive: new provider, new migration, new webhook route.
