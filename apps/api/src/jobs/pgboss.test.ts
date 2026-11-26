import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ConsoleMailer, setMailer } from "../mail/mailer";
import { enqueueJob, getBoss, getJobStats, startJobs, stopJobs } from "./index";
import type { EmailJob } from "./types";

const delivered: EmailJob[] = [];

function waitFor(predicate: () => boolean, timeoutMs = 20_000): Promise<void> {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const tick = (): void => {
      if (predicate()) {
        resolve();
        return;
      }
      if (Date.now() - startedAt > timeoutMs) {
        reject(new Error("timed out waiting for the job worker"));
        return;
      }
      setTimeout(tick, 100);
    };
    tick();
  });
}

/**
 * Real pg-boss on the test PostgreSQL database (08A Part F).
 * Jobs live in PostgreSQL, so this proves enqueue -> worker -> mailer wiring
 * and that queue policies and daily schedules are registered.
 */
describe("pg-boss integration (08A-F)", () => {
  beforeAll(async () => {
    setMailer({
      sendPasswordReset: async (message) => {
        delivered.push({ kind: "password-reset", ...message });
      },
      sendWelcome: async (message) => {
        delivered.push({ kind: "welcome", ...message });
      },
    });
    const started = await startJobs({ force: true });
    expect(started).toBe(true);
  });

  afterAll(async () => {
    await stopJobs();
    setMailer(new ConsoleMailer());
  });

  it("registers retry policies and daily schedules", async () => {
    const boss = getBoss();
    expect(boss).not.toBeNull();

    const queue = await boss!.getQueue("email.send");
    expect(queue?.retryLimit).toBe(5);
    expect(queue?.retryBackoff).toBe(true);

    const purge = await boss!.getSchedule("translation.purge-stale");
    expect(purge?.cron).toBe("0 3 * * *");

    const media = await boss!.getSchedule("media.cleanup");
    expect(media?.cron).toBe("30 3 * * *");
  });

  it("runs an email job through PostgreSQL", async () => {
    delivered.length = 0;
    const jobId = await enqueueJob<EmailJob>("email.send", {
      kind: "password-reset",
      to: "owner@example.com",
      resetUrl: "https://menu.test/reset?token=abc",
      expiresInMinutes: 30,
    });
    expect(jobId).toBeTruthy();

    await waitFor(() => delivered.length === 1);
    expect(delivered[0]).toMatchObject({
      kind: "password-reset",
      to: "owner@example.com",
      resetUrl: "https://menu.test/reset?token=abc",
    });

    const stats = await getJobStats();
    expect(stats.queued).toBeGreaterThanOrEqual(0);
    expect(stats.failed).toBe(0);
  });
});
