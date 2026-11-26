import nodemailer, { type Transporter } from "nodemailer";
import { env } from "../config";
import { logger } from "../logger";

export interface PasswordResetEmail {
  to: string;
  resetUrl: string;
  expiresInMinutes: number;
}

export interface WelcomeEmail {
  to: string;
  restaurantName: string;
  loginUrl: string;
}

/**
 * Email boundary (08A Part C, FR-04).
 *
 * The API depends on this interface, so the transport can be swapped without
 * touching the auth service. `MAIL_TRANSPORT=console` prints the message in
 * development; `smtp` sends through nodemailer.
 */
export interface Mailer {
  sendPasswordReset(message: PasswordResetEmail): Promise<void>;
  sendWelcome(message: WelcomeEmail): Promise<void>;
}

export function passwordResetTemplate(
  message: PasswordResetEmail,
): { subject: string; text: string; html: string } {
  const subject = "Reset your QuickMenu QR password";
  const text = [
    "We received a request to reset your QuickMenu QR password.",
    "",
    `Open this link to choose a new password: ${message.resetUrl}`,
    "",
    `The link expires in ${message.expiresInMinutes} minutes.`,
    "If you did not ask for this, you can ignore this email.",
  ].join("\n");
  const html = [
    "<p>We received a request to reset your QuickMenu QR password.</p>",
    `<p><a href="${escapeHtml(message.resetUrl)}">Choose a new password</a></p>`,
    `<p>The link expires in ${message.expiresInMinutes} minutes.`,
    " If you did not ask for this, you can ignore this email.</p>",
  ].join("");
  return { subject, text, html };
}

export function welcomeTemplate(
  message: WelcomeEmail,
): { subject: string; text: string; html: string } {
  const subject = `Welcome to QuickMenu QR, ${message.restaurantName}`;
  const text = [
    `Your restaurant "${message.restaurantName}" is ready.`,
    "",
    "Sign in to build your menu, print table QR codes, and watch orders arrive:",
    message.loginUrl,
    "",
    "Change the temporary password after your first sign-in.",
  ].join("\n");
  const html = [
    `<p>Your restaurant <strong>${escapeHtml(message.restaurantName)}</strong> is ready.</p>`,
    `<p><a href="${escapeHtml(message.loginUrl)}">Sign in to QuickMenu QR</a></p>`,
    "<p>Change the temporary password after your first sign-in.</p>",
  ].join("");
  return { subject, text, html };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export class ConsoleMailer implements Mailer {
  async sendPasswordReset(message: PasswordResetEmail): Promise<void> {
    logger.info(
      {
        to: message.to,
        expiresInMinutes: message.expiresInMinutes,
        resetUrl: message.resetUrl,
      },
      "password reset email (console transport)",
    );
  }

  async sendWelcome(message: WelcomeEmail): Promise<void> {
    logger.info(
      { to: message.to, restaurantName: message.restaurantName, loginUrl: message.loginUrl },
      "welcome email (console transport)",
    );
  }
}

export class SmtpMailer implements Mailer {
  constructor(
    private readonly transporter: Transporter,
    private readonly from = env.MAIL_FROM,
  ) {}

  async sendPasswordReset(message: PasswordResetEmail): Promise<void> {
    const { subject, text, html } = passwordResetTemplate(message);
    await this.transporter.sendMail({ from: this.from, to: message.to, subject, text, html });
  }

  async sendWelcome(message: WelcomeEmail): Promise<void> {
    const { subject, text, html } = welcomeTemplate(message);
    await this.transporter.sendMail({ from: this.from, to: message.to, subject, text, html });
  }
}

/** Builds the SMTP transport from `SMTP_*`; called only when SMTP is selected. */
export function createSmtpMailer(): Mailer {
  const port = env.SMTP_PORT > 0 ? env.SMTP_PORT : 587;
  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: env.SMTP_USER
      ? { user: env.SMTP_USER, pass: env.SMTP_PASS || env.SMTP_PASSWORD }
      : undefined,
  });
  logger.info({ host: env.SMTP_HOST, port }, "SMTP mailer configured");
  return new SmtpMailer(transporter);
}

let activeMailer: Mailer | null = null;

export function getMailer(): Mailer {
  if (activeMailer) return activeMailer;
  if (env.MAIL_TRANSPORT === "smtp" && env.SMTP_HOST) {
    activeMailer = createSmtpMailer();
  } else {
    // Console is the safe default: no credentials needed, nothing leaves the box.
    activeMailer = new ConsoleMailer();
  }
  return activeMailer;
}

/** Test/adapter hook. */
export function setMailer(mailer: Mailer | null): void {
  activeMailer = mailer;
}
