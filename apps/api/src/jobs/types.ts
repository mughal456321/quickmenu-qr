/**
 * Background job contracts (08A Part F).
 *
 * Payloads are plain JSON because they are stored in PostgreSQL by pg-boss.
 */

export type JobName =
  | "email.send"
  | "translation.prewarm"
  | "translation.purge-stale"
  | "media.cleanup";

export interface JobStats {
  /** Jobs waiting or running. */
  queued: number;
  /** Jobs that exhausted their retries. */
  failed: number;
}

export interface PasswordResetJob {
  kind: "password-reset";
  to: string;
  resetUrl: string;
  expiresInMinutes: number;
}

export interface WelcomeJob {
  kind: "welcome";
  to: string;
  restaurantName: string;
  loginUrl: string;
}

export type EmailJob = PasswordResetJob | WelcomeJob;

export interface PrewarmJob {
  restaurantId: string;
}

/** Debounce window for repeated menu edits (08A Part F.2). */
export const PREWARM_DEBOUNCE_MS = 30_000;

export const ZERO_JOB_STATS: JobStats = { queued: 0, failed: 0 };
