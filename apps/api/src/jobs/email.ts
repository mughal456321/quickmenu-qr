import { logger } from "../logger";
import { getMailer } from "../mail/mailer";
import type { EmailJob } from "./types";

/**
 * Email jobs (08A Part C.2).
 *
 * The request only ever enqueues; the worker calls the mailer. When the queue
 * is not running (tests, or an API process that failed to start pg-boss) the
 * message is sent directly so password reset still works in development.
 */

export type EnqueueEmail = (data: EmailJob) => Promise<string | null>;

/** Sends the message through the configured mailer. */
export async function sendEmailJob(data: EmailJob): Promise<void> {
  const mailer = getMailer();
  if (data.kind === "password-reset") {
    await mailer.sendPasswordReset({
      to: data.to,
      resetUrl: data.resetUrl,
      expiresInMinutes: data.expiresInMinutes,
    });
    return;
  }
  await mailer.sendWelcome({
    to: data.to,
    restaurantName: data.restaurantName,
    loginUrl: data.loginUrl,
  });
}

/**
 * Tries the queue first, then falls back to a direct send.
 *
 * Returns how the message left the process. Never throws: mail must not break
 * a password reset or a registration.
 */
export async function dispatchEmail(
  data: EmailJob,
  enqueue: EnqueueEmail
): Promise<"queued" | "sent" | "failed"> {
  try {
    const jobId = await enqueue(data);
    if (jobId) return "queued";
  } catch (error) {
    logger.warn({ err: error, kind: data.kind }, "email enqueue failed, sending directly");
  }

  try {
    await sendEmailJob(data);
    return "sent";
  } catch (error) {
    // 08A Part H: SMTP down must not fail the request; the job log carries it.
    logger.error({ err: error, kind: data.kind }, "email send failed");
    return "failed";
  }
}
