/**
 * Reusable wrapper for every outbound HTTP call (08A Part A).
 *
 * - bounded by a timeout (default 3 s, the translation budget in the SRS)
 * - retries with exponential backoff and jitter, only for idempotent calls
 * - per-service circuit breaker
 * - typed errors, so callers can fall back instead of guessing
 *
 * Logs carry the service name and the failure kind only: never headers, keys,
 * request bodies, or customer data.
 */
import { logger } from "../logger";
import {
  breakerState,
  recordFailure,
  recordSuccess,
  type BreakerOptions,
} from "./breaker";
import {
  ExternalTimeout,
  ExternalUnavailable,
  isRetryable,
} from "./errors";

export interface CallOptions extends BreakerOptions {
  /** Name used in logs and as the breaker key. */
  service: string;
  /** Per attempt. Default 3000 ms. */
  timeoutMs?: number;
  /** Extra attempts after the first. Default 2. */
  retries?: number;
  /** Retries are only allowed when the call can be repeated safely. */
  idempotent?: boolean;
  /** Base delay for exponential backoff. Default 200 ms. */
  backoffBaseMs?: number;
  /** Injectable for tests. */
  sleep?: (ms: number) => Promise<void>;
}

const DEFAULTS = {
  timeoutMs: 3_000,
  retries: 2,
  backoffBaseMs: 200,
};

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Exponential backoff with jitter, capped so a request cannot hang. */
export function backoffDelay(
  attempt: number,
  baseMs: number,
  random: () => number = Math.random,
): number {
  const exponential = baseMs * 2 ** attempt;
  const jitter = Math.floor(random() * baseMs);
  return Math.min(exponential + jitter, 2_000);
}

/**
 * Run `operation` with timeout, retry and breaker protection.
 *
 * `operation` receives an AbortSignal and must pass it to fetch so the timeout
 * actually cancels the socket.
 */
export async function callExternal<T>(
  options: CallOptions,
  operation: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const {
    service,
    timeoutMs = DEFAULTS.timeoutMs,
    retries = DEFAULTS.retries,
    idempotent = true,
    backoffBaseMs = DEFAULTS.backoffBaseMs,
    sleep = defaultSleep,
  } = options;

  const verdict = breakerState(service, options);
  if (verdict === "open") {
    throw new ExternalUnavailable(service, `${service} circuit is open`);
  }

  const attempts = idempotent ? retries + 1 : 1;
  let lastError: unknown;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const result = await operation(controller.signal);
      recordSuccess(service);
      return result;
    } catch (error) {
      lastError = error;
      const failure = controller.signal.aborted
        ? new ExternalTimeout(service, timeoutMs)
        : error;

      recordFailure(service, options);

      const retryable = isRetryable(failure);
      logger.warn(
        {
          service,
          attempt: attempt + 1,
          of: attempts,
          failure: failure instanceof Error ? failure.name : "unknown",
        },
        "external call failed",
      );

      if (!retryable || attempt === attempts - 1) throw failure;
      await sleep(backoffDelay(attempt, backoffBaseMs));
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError;
}
