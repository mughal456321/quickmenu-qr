import { afterEach, describe, expect, it, vi } from "vitest";
import { ConsoleMailer, setMailer } from "../mail/mailer";
import { dispatchEmail, sendEmailJob } from "./email";
import type { EmailJob } from "./types";

const RESET: EmailJob = {
  kind: "password-reset",
  to: "owner@example.com",
  resetUrl: "https://menu.test/reset?token=abc",
  expiresInMinutes: 30,
};

const WELCOME: EmailJob = {
  kind: "welcome",
  to: "owner@example.com",
  restaurantName: "Cafe Aroma",
  loginUrl: "https://menu.test/login",
};

const sent: EmailJob[] = [];

function fakeMailer(fail = false) {
  sent.length = 0;
  setMailer({
    sendPasswordReset: async (message) => {
      if (fail) throw new Error("SMTP down");
      sent.push({ kind: "password-reset", ...message });
    },
    sendWelcome: async (message) => {
      if (fail) throw new Error("SMTP down");
      sent.push({ kind: "welcome", ...message });
    },
  });
}

afterEach(() => {
  setMailer(new ConsoleMailer());
});

describe("email jobs (08A-C/F)", () => {
  it("hands the message to the queue when a worker is running", async () => {
    fakeMailer();
    const enqueue = vi.fn(async () => "job-1");

    await expect(dispatchEmail(RESET, enqueue)).resolves.toBe("queued");
    expect(enqueue).toHaveBeenCalledWith(RESET);
    expect(sent).toEqual([]);
  });

  it("sends directly when no queue is available", async () => {
    fakeMailer();

    await expect(dispatchEmail(RESET, async () => null)).resolves.toBe("sent");
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ kind: "password-reset", to: "owner@example.com" });
  });

  it("sends directly when enqueue throws", async () => {
    fakeMailer();

    await expect(
      dispatchEmail(WELCOME, async () => {
        throw new Error("pg-boss down");
      })
    ).resolves.toBe("sent");
    expect(sent[0]).toMatchObject({ kind: "welcome", restaurantName: "Cafe Aroma" });
  });

  it("reports a failed delivery without throwing (SMTP down)", async () => {
    fakeMailer(true);

    await expect(dispatchEmail(RESET, async () => null)).resolves.toBe("failed");
  });

  it("renders both templates through the mailer", async () => {
    fakeMailer();
    await sendEmailJob(RESET);
    await sendEmailJob(WELCOME);
    expect(sent.map((message) => message.kind)).toEqual(["password-reset", "welcome"]);
  });
});
