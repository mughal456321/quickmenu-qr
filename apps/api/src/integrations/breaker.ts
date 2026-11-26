/**
 * Circuit breaker for outbound calls (08A Part A).
 *
 * State is per service name and kept in memory: the API is stateless, so each
 * instance protects itself. Open after `failureThreshold` failures inside
 * `windowMs`, stay open for `cooldownMs`, then allow a single half-open trial.
 */

export interface BreakerOptions {
  /** Failures inside the window that open the circuit. Default 5. */
  failureThreshold?: number;
  /** Sliding window for counting failures. Default 60 s. */
  windowMs?: number;
  /** How long the circuit stays open. Default 60 s. */
  cooldownMs?: number;
}

interface BreakerState {
  failures: number[];
  openUntil: number;
  halfOpen: boolean;
}

const DEFAULTS: Required<BreakerOptions> = {
  failureThreshold: 5,
  windowMs: 60_000,
  cooldownMs: 60_000,
};

const states = new Map<string, BreakerState>();

function stateFor(service: string): BreakerState {
  let state = states.get(service);
  if (!state) {
    state = { failures: [], openUntil: 0, halfOpen: false };
    states.set(service, state);
  }
  return state;
}

export type BreakerVerdict = "closed" | "open" | "half_open";

export function breakerState(
  service: string,
  _options: BreakerOptions = {},
  now = Date.now(),
): BreakerVerdict {
  const state = stateFor(service);
  if (state.openUntil === 0) return "closed";
  if (now < state.openUntil) return "open";
  if (!state.halfOpen) {
    state.halfOpen = true;
    return "half_open";
  }
  // A trial call is already in flight; keep rejecting until it settles.
  return "open";
}

export function recordSuccess(service: string): void {
  const state = stateFor(service);
  state.failures = [];
  state.openUntil = 0;
  state.halfOpen = false;
}

export function recordFailure(
  service: string,
  options: BreakerOptions = {},
  now = Date.now(),
): void {
  const { failureThreshold, windowMs, cooldownMs } = { ...DEFAULTS, ...options };
  const state = stateFor(service);
  state.failures = state.failures.filter((at) => now - at <= windowMs);
  state.failures.push(now);
  state.halfOpen = false;
  if (state.failures.length >= failureThreshold) {
    state.openUntil = now + cooldownMs;
    state.failures = [];
  }
}

/** Test hook: forget every breaker. */
export function resetBreakers(): void {
  states.clear();
}
