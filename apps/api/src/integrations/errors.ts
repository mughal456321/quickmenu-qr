/**
 * Typed errors for outbound calls (08A Part A).
 *
 * Services translate these into fallbacks; nothing here ever carries an API key
 * or customer data in its message.
 */

export type ExternalFailure =
  | "timeout"
  | "rate_limited"
  | "unavailable"
  | "bad_response";

export class ExternalError extends Error {
  constructor(
    readonly failure: ExternalFailure,
    readonly service: string,
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "ExternalError";
  }
}

export class ExternalTimeout extends ExternalError {
  constructor(service: string, timeoutMs: number) {
    super("timeout", service, `${service} did not answer within ${timeoutMs} ms`);
    this.name = "ExternalTimeout";
  }
}

export class ExternalRateLimited extends ExternalError {
  constructor(service: string, message = `${service} rate limit reached`) {
    super("rate_limited", service, message, 429);
    this.name = "ExternalRateLimited";
  }
}

export class ExternalUnavailable extends ExternalError {
  constructor(service: string, message: string, status?: number) {
    super("unavailable", service, message, status);
    this.name = "ExternalUnavailable";
  }
}

export class ExternalBadResponse extends ExternalError {
  constructor(service: string, message: string) {
    super("bad_response", service, message);
    this.name = "ExternalBadResponse";
  }
}

/** Only failures that may succeed when retried. */
export function isRetryable(error: unknown): boolean {
  if (error instanceof ExternalTimeout) return true;
  if (error instanceof ExternalUnavailable) return true;
  if (error instanceof ExternalRateLimited) return true;
  return false;
}
