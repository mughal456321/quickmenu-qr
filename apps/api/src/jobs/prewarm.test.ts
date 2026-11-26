import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPrewarmScheduler } from "./translationJobs";

/**
 * `translation.prewarm` debounce (08A Part F, tests: scheduling, debounce).
 * Fake timers make the 30-second window instant and deterministic.
 */
describe("translation prewarm debounce (08A-F)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("waits 30 seconds and enqueues once for repeated edits", async () => {
    const enqueued: string[] = [];
    const scheduler = createPrewarmScheduler(async (restaurantId) => {
      enqueued.push(restaurantId);
    });

    scheduler.schedule("restaurant-1");
    await vi.advanceTimersByTimeAsync(20_000);
    scheduler.schedule("restaurant-1");
    await vi.advanceTimersByTimeAsync(29_000);
    expect(enqueued).toEqual([]);

    await vi.advanceTimersByTimeAsync(1_500);
    expect(enqueued).toEqual(["restaurant-1"]);
    expect(scheduler.pending()).toEqual([]);
  });

  it("debounces each restaurant independently", async () => {
    const enqueued: string[] = [];
    const scheduler = createPrewarmScheduler(async (restaurantId) => {
      enqueued.push(restaurantId);
    });

    scheduler.schedule("restaurant-1");
    await vi.advanceTimersByTimeAsync(10_000);
    scheduler.schedule("restaurant-2");
    await vi.advanceTimersByTimeAsync(21_000);

    expect(enqueued).toEqual(["restaurant-1"]);
    expect(scheduler.pending()).toEqual(["restaurant-2"]);

    await vi.advanceTimersByTimeAsync(9_000);
    expect(enqueued).toEqual(["restaurant-1", "restaurant-2"]);
  });

  it("reset cancels pending work", async () => {
    const enqueued: string[] = [];
    const scheduler = createPrewarmScheduler(async (restaurantId) => {
      enqueued.push(restaurantId);
    });

    scheduler.schedule("restaurant-1");
    scheduler.reset();
    await vi.advanceTimersByTimeAsync(60_000);

    expect(enqueued).toEqual([]);
    expect(scheduler.pending()).toEqual([]);
  });

  it("never throws when enqueue fails", async () => {
    const scheduler = createPrewarmScheduler(async () => {
      throw new Error("queue down");
    });

    scheduler.schedule("restaurant-1");
    await vi.advanceTimersByTimeAsync(30_000);
    expect(scheduler.pending()).toEqual([]);
  });
});
