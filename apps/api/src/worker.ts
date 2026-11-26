import { env } from "./config";
import { closePool, runMigrations } from "./db";
import { startJobs, stopJobs } from "./jobs";
import { logger } from "./logger";

/**
 * Standalone job worker (08A Part F.1).
 *
 * Run with `npm run start:worker -w apps/api`. In development the API process
 * can also start the same workers (`startJobs()` in `server.ts`); running both
 * is safe because pg-boss leases each job to exactly one worker.
 */
async function main(): Promise<void> {
  await runMigrations();
  const started = await startJobs();
  if (!started) {
    logger.error("worker did not start: jobs are disabled in this environment");
    process.exit(1);
  }

  logger.info({ pid: process.pid }, "worker ready");

  let stopping = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (stopping) return;
    stopping = true;
    logger.info({ signal }, "worker shutting down");
    await stopJobs();
    await closePool();
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

if (env.NODE_ENV !== "test") {
  main().catch((error: unknown) => {
    logger.error({ err: error }, "worker failed to start");
    process.exit(1);
  });
}
