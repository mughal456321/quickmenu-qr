import { env } from "../config";

const configuredOrigins = new Set(
  env.FRONTEND_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0),
);

/**
 * Any `http://localhost:<port>` or `http://127.0.0.1:<port>`.
 *
 * `next dev` moves to the next free port when 3000 is busy. Without this a
 * developer landing on 3001 gets an opaque network error on every request
 * instead of a working app. Production keeps the strict allow-list only.
 */
const localDevOrigin = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

/**
 * A private-network address, used when the app is opened from a phone on the
 * same Wi-Fi (`10.x`, `192.168.x`, `172.16-31.x`). The laptop's address changes
 * between networks, so a static allow-list cannot keep up. Development only;
 * production keeps the strict FRONTEND_ORIGIN allow-list.
 */
const privateDevOrigin =
  /^http:\/\/(?:10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})(?::\d+)?$/;

export function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true;
  if (configuredOrigins.has(origin)) return true;
  return (
    env.NODE_ENV !== "production" &&
    (localDevOrigin.test(origin) || privateDevOrigin.test(origin))
  );
}
