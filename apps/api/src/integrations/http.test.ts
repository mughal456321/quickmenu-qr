import { describe, expect, it, beforeEach } from "vitest";
import { resetBreakers } from "./breaker";
import { ExternalBadResponse, ExternalTimeout, ExternalUnavailable } from "./errors";
import { backoffDelay, callExternal } from "./http";

const instantSleep = () => Promise.resolve();

describe("integrations wrapper (08A-A, NFR-R1)", () => {
  beforeEach(() => resetBreakers());

  it("returns the value when the call succeeds", async () => {
    const value = await callExternal(
      { service: "demo", sleep: instantSleep },
      async () => "ok",
    );
    expect(value).toBe("ok");
  });

  it("aborts a call that exceeds the timeout", async () => {
    await expect(
      callExternal(
        { service: "slow", timeoutMs: 10, retries: 0, sleep: instantSleep },
        (signal) =>
          new Promise((_resolve, reject) => {
            signal.addEventListener("abort", () => reject(new Error("aborted")));
          }),
      ),
    ).rejects.toBeInstanceOf(ExternalTimeout);
  });

  it("retries an idempotent call and succeeds on the second attempt", async () => {
    let calls = 0;
    const value = await callExternal(
      { service: "flaky", retries: 2, sleep: instantSleep },
      async () => {
        calls += 1;
        if (calls === 1) throw new ExternalUnavailable("flaky", "temporary");
        return calls;
      },
    );
    expect(value).toBe(2);
  });

  it("does not retry a non-idempotent call", async () => {
    let calls = 0;
    await expect(
      callExternal(
        { service: "once", idempotent: false, retries: 3, sleep: instantSleep },
        async () => {
          calls += 1;
          throw new ExternalUnavailable("once", "temporary");
        },
      ),
    ).rejects.toBeInstanceOf(ExternalUnavailable);
    expect(calls).toBe(1);
  });

  it("does not retry a bad response", async () => {
    let calls = 0;
    await expect(
      callExternal({ service: "bad", retries: 3, sleep: instantSleep }, async () => {
        calls += 1;
        throw new ExternalBadResponse("bad", "invalid payload");
      }),
    ).rejects.toBeInstanceOf(ExternalBadResponse);
    expect(calls).toBe(1);
  });

  it("opens the circuit after 5 failures and rejects immediately", async () => {
    let calls = 0;
    const fail = () =>
      callExternal({ service: "breaker", retries: 0, sleep: instantSleep }, async () => {
        calls += 1;
        throw new ExternalUnavailable("breaker", "down");
      });

    for (let i = 0; i < 5; i += 1) await expect(fail()).rejects.toBeTruthy();
    expect(calls).toBe(5);

    await expect(fail()).rejects.toBeInstanceOf(ExternalUnavailable);
    expect(calls).toBe(5); // short-circuited, the operation never ran
  });

  it("closes the circuit again after a successful half-open trial", async () => {
    const options = {
      service: "recover",
      retries: 0,
      cooldownMs: 1,
      sleep: instantSleep,
    };
    for (let i = 0; i < 5; i += 1) {
      await expect(
        callExternal(options, async () => {
          throw new ExternalUnavailable("recover", "down");
        }),
      ).rejects.toBeTruthy();
    }

    await new Promise((resolve) => setTimeout(resolve, 5));

    const value = await callExternal(options, async () => "back");
    expect(value).toBe("back");
  });

  it("grows the backoff exponentially and caps it", () => {
    expect(backoffDelay(0, 100, () => 0)).toBe(100);
    expect(backoffDelay(1, 100, () => 0)).toBe(200);
    expect(backoffDelay(5, 100, () => 0)).toBe(2_000);
    expect(backoffDelay(0, 100, () => 0.999)).toBeGreaterThanOrEqual(100);
  });
});
