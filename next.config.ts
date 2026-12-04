import type { NextConfig } from "next";

// The only domain Google should index (keep in sync with src/lib/site.ts).
const PRODUCTION_URL = "https://clubmc27.tn";

// Set by Vercel at build time: "production", "preview" or "development".
const vercelEnv = process.env.VERCEL_ENV;

// Paths that must keep working on every host: the admin dashboard (its login
// cookie, installed PWA and push notifications are tied to the host it was
// opened on), the API used by the QR-menu app, and the admin service worker.
// Everything else on a non-canonical host is a duplicate of clubmc27.tn.
const PUBLIC_PATHS = "/:path((?!admin|api/|sw\\.js).*)";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  async redirects() {
    return [
      // www.clubmc27.tn → clubmc27.tn. Vercel's Domains tab should already do
      // this; this rule is the safety net if www is added without a redirect.
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.clubmc27.tn" }],
        destination: `${PRODUCTION_URL}/:path*`,
        permanent: true,
      },
      // Production deployments are also reachable on *.vercel.app
      // (mc-27.vercel.app and friends): send those visitors and crawlers to the
      // real domain. Preview deployments are left alone so they stay testable.
      ...(vercelEnv === "production"
        ? [
            {
              source: PUBLIC_PATHS,
              has: [{ type: "host" as const, value: ".*\\.vercel\\.app" }],
              destination: `${PRODUCTION_URL}/:path`,
              permanent: true,
            },
          ]
        : []),
    ];
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
      // Never let a preview deployment compete with the real site in Google.
      // (Production gets no X-Robots-Tag at all.)
      ...(vercelEnv === "preview"
        ? [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }]
        : []),
    ];
  },
};

export default nextConfig;
