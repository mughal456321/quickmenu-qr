import { describe, expect, it, vi } from "vitest";
import type { Transporter } from "nodemailer";
import {
  ConsoleMailer,
  SmtpMailer,
  passwordResetTemplate,
  welcomeTemplate,
} from "./mailer";

function fakeTransport() {
  const sent: Array<Record<string, unknown>> = [];
  const transport = {
    sendMail: vi.fn(async (message: Record<string, unknown>) => {
      sent.push(message);
      return { messageId: "test" };
    }),
  } as unknown as Transporter;
  return { transport, sent };
}

describe("mailer (08A-C, FR-04)", () => {
  it("builds the password reset message with the link and expiry", () => {
    const built = passwordResetTemplate({
      to: "owner@example.com",
      resetUrl: "https://menu.test/reset?token=abc",
      expiresInMinutes: 30,
    });
    expect(built.subject).toMatch(/reset/i);
    expect(built.text).toContain("https://menu.test/reset?token=abc");
    expect(built.text).toContain("30 minutes");
    expect(built.html).toContain('href="https://menu.test/reset?token=abc"');
  });

  it("builds the welcome message for a new restaurant", () => {
    const built = welcomeTemplate({
      to: "owner@example.com",
      restaurantName: "Cafe Aroma",
      loginUrl: "https://menu.test/login",
    });
    expect(built.subject).toContain("Cafe Aroma");
    expect(built.text).toContain("https://menu.test/login");
  });

  it("escapes customer-controlled text in HTML templates", () => {
    const built = welcomeTemplate({
      to: "owner@example.com",
      restaurantName: '<script>alert("x")</script>',
      loginUrl: "https://menu.test/login",
    });
    expect(built.html).not.toContain("<script>");
    expect(built.html).toContain("&lt;script&gt;");
  });

  it("sends both templates through nodemailer", async () => {
    const { transport, sent } = fakeTransport();
    const mailer = new SmtpMailer(transport, "QuickMenu <no-reply@test>");

    await mailer.sendPasswordReset({
      to: "owner@example.com",
      resetUrl: "https://menu.test/reset?token=abc",
      expiresInMinutes: 30,
    });
    await mailer.sendWelcome({
      to: "owner@example.com",
      restaurantName: "Cafe Aroma",
      loginUrl: "https://menu.test/login",
    });

    expect(sent).toHaveLength(2);
    expect(sent[0]).toMatchObject({ from: "QuickMenu <no-reply@test>", to: "owner@example.com" });
    expect(sent[1]!.subject).toContain("Cafe Aroma");
  });

  it("console transport never touches the network", async () => {
    const mailer = new ConsoleMailer();
    await expect(
      mailer.sendPasswordReset({
        to: "owner@example.com",
        resetUrl: "https://menu.test/reset?token=abc",
        expiresInMinutes: 30,
      }),
    ).resolves.toBeUndefined();
  });
});
