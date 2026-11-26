import { PgBoss, type SendOptions } from "pg-boss";
import { env } from "../config";
import { logger } from "../logger";
import { dispatchEmail, sendEmailJob, type EnqueueEmail } from "./email";
import { cleanupMedia } from "./mediaJobs";
import {
  createPrewarmScheduler,
  prewarmRestaurant,
  purgeStaleTranslations,
} from "./translationJobs";
import type { EmailJob, JobName, JobStats, PrewarmJob } from "./types";
import { ZERO_JOB_STATS } from "./types";

/**
 * Background jobs (08A Part F).
 *
 * pg-boss stores jobs in the same PostgreSQL database as the application, so no
 * Redis is needed. State is process-local only for the boss handle: jobs
 * themselves survive a crash because they live in `pgboss.job`.
 */

interface QueueDefinition {
  name: JobName;
  retryLimit: number;
  retryDelay: number;
  retryBackoff: boolean;
  expireInSeconds: number;
}

const QUEUES: QueueDefinition[] = [
  { name: "email.send", retryLimit: 5, retryDelay: 10, retryBackoff: true, expireInSeconds: 60 },
  {
    name: "translation.prewarm",
    retryLimit: 2,
    retryDelay: 30,
    retryBackoff: true,
    expireInSeconds: 120,
  },
  {
    name: "translation.purge-stale",
    retryLimit: 2,
    retryDelay: 60,
    retryBackoff: true,
    expireInSeconds: 300,
  },
  { name: "media.cleanup", retryLimit: 1, retryDelay: 60, retryBackoff: true, expireInSeconds: 300 },
];

let boss: PgBoss | null = null;

/** Enqueues one job and tells the scheduler to run the debounced prewarm. */
const prewarmScheduler = createPrewarmScheduler(async (restaurantId) => {
  await enqueueJob<PrewarmJob>("translation.prewarm", { restaurantId }, { singletonKey: restaurantId });
});

export function areJobsRunning(): boolean {
  return boss !== null;
}

export function getBoss(): PgBoss | null {
  return boss;
}

/** Inserts a job; returns null when no worker is running in this process. */
export async function enqueueJob<T extends object>(
  name: JobName,
  data: T,
  options?: SendOptions
): Promise<string | null> {
  if (!boss) return null;
  return boss.send(name, data, options);
}

/** Queues an email, falling back to a direct send (Part C.2). */
export async function queueEmail(data: EmailJob): Promise<"queued" | "sent" | "failed"> {
  const enqueue: EnqueueEmail = (job) => enqueueJob("email.send", job);
  return dispatchEmail(data, enqueue);
}

/**
 * Arms the 30-second debounce. No-op when the queue is not running, which keeps
 * tests and read-only processes free of timers.
 */
export function schedulePrewarm(restaurantId: string): void {
  if (!boss) return;
  prewarmScheduler.schedule(restaurantId);
}

/** Sums the queues this application owns; any queue error reports zero. */
export async function getJobStats(): Promise<JobStats> {
  if (!boss) return { ...ZERO_JOB_STATS };

  const totals = { ...ZERO_JOB_STATS };
  for (const queue of QUEUES) {
    try {
      const stats = await boss.getQueueStats(queue.name);
      for (const row of stats) {
        totals.queued += row.queuedCount + row.activeCount + row.deferredCount;
        totals.failed += row.failedCount;
      }
    } catch (error) {
      logger.warn({ err: error, queue: queue.name }, "job stats unavailable");
    }
  }
  return totals;
}

/**
 * Starts pg-boss, creates the queues, registers workers and daily schedules.
 * Returns false in tests unless `force` is set (the pg-boss integration test).
 */
export async function startJobs(options: { force?: boolean } = {}): Promise<boolean> {
  if (boss) return true;
  if (env.NODE_ENV === "test" && !options.force) return false;

  const instance = new PgBoss({
    connectionString: env.DATABASE_URL,
    application_name: "quickmenu-jobs",
    schema: "pgboss",
    max: 4,
  });
  instance.on("error", (error) => logger.error({ err: error }, "pg-boss error"));
  instance.on("warning", (warning) => logger.warn({ warning }, "pg-boss warning"));

  await instance.start();
  for (const queue of QUEUES) {
    await instance.createQueue(queue.name, {
      retryLimit: queue.retryLimit,
      retryDelay: queue.retryDelay,
      retryBackoff: queue.retryBackoff,
      expireInSeconds: queue.expireInSeconds,
    });
  }

  // Daily maintenance. UTC by default; local time does not matter for cleanup.
  await instance.schedule("translation.purge-stale", "0 3 * * *");
  await instance.schedule("media.cleanup", "30 3 * * *");

  await instance.work<EmailJob>("email.send", { batchSize: 1 }, async (jobs) => {
    for (const job of jobs) {
      logger.info({ jobId: job.id, kind: job.data.kind, attempt: job.retryCount }, "email.send");
      await sendEmailJob(job.data);
    }
  });

  await instance.work<PrewarmJob>("translation.prewarm", async (jobs) => {
    for (const job of jobs) {
      logger.info({ jobId: job.id, attempt: job.retryCount }, "translation.prewarm");
      await prewarmRestaurant(job.data.restaurantId);
    }
  });

  await instance.work("translation.purge-stale", async (jobs) => {
    for (const job of jobs) {
      logger.info({ jobId: job.id }, "translation.purge-stale");
      await purgeStaleTranslations();
    }
  });

  await instance.work("media.cleanup", async (jobs) => {
    for (const job of jobs) {
      logger.info({ jobId: job.id }, "media.cleanup");
      await cleanupMedia();
    }
  });

  boss = instance;
  logger.info({ queues: QUEUES.length }, "background jobs started");
  return true;
}

/** Stops polling and closes pg-boss' own pool; queued jobs stay in PostgreSQL. */
export async function stopJobs(): Promise<void> {
  prewarmScheduler.reset();
  if (!boss) return;
  const instance = boss;
  boss = null;
  try {
    await instance.stop({ close: true, graceful: true, timeout: 5_000 });
    logger.info("background jobs stopped");
  } catch (error) {
    logger.warn({ err: error }, "background jobs did not stop cleanly");
  }
}

/** Test hook: exposes the debounce scheduler without starting pg-boss. */
export const prewarm = prewarmScheduler;
