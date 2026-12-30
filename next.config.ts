import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The Docker image sets this to get a self-contained server bundle. It's off
  // by default because `next start` doesn't serve standalone builds.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  // Server-only: never expose upstream API keys to the client bundle.
  // (Keys without the NEXT_PUBLIC_ prefix are already server-only; this
  // config exists so the intent is explicit for future contributors.)
  env: {},
  // The CSP itself is per-request (it carries a nonce), so it lives in
  // src/proxy.ts. These are static and apply to every response.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Browsers ignore this over plain http, so local use is unaffected.
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
