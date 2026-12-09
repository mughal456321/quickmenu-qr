/** @type {import('next').NextConfig} */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";
const API_ORIGIN = new URL(API_URL).origin;
const API_PORT = new URL(API_URL).port || (new URL(API_URL).protocol === "https:" ? "443" : "80");
const WS_ORIGIN = API_ORIGIN.replace(/^http/, "ws");
const isDev = process.env.NODE_ENV !== "production";

// In development the browser may derive the API host from the page URL, so a
// phone opening http://<laptop-ip>:3000 calls http://<laptop-ip>:4000. CSP host
// sources cannot express an IP range, so allow any host on the API port while
// developing. Production keeps the single configured API origin (D-82).
const devApiSources = isDev ? ` http://*:${API_PORT} ws://*:${API_PORT}` : "";

// Next.js App Router injects small inline bootstrap scripts. Without a nonce
// runtime we keep 'unsafe-inline' (documented in docs/NFR_RESULTS.md); all
// other sources are locked down.
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com",
  `connect-src 'self' ${API_ORIGIN} ${WS_ORIGIN} https://*.sentry.io${devApiSources}`,
  "font-src 'self' data:",
  "manifest-src 'self'",
  "worker-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "cloudinary.com" },
    ],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

module.exports = nextConfig;
