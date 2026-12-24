import type { NextConfig } from "next";

/**
 * R4-13 (audit 23 Dec 2026): the frontend sent no anti-framing or hardening
 * headers. `frame-ancestors 'self'` (and X-Frame-Options for older
 * browsers) stops other sites embedding the app for clickjacking; the app's
 * own document previews are blob: iframes on this origin and are unaffected.
 * The CSP deliberately restricts only framing, plugins and <base>; a full
 * script-src policy needs an inventory of the third-party scripts first.
 */
const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
  },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Allow larger file uploads for document processing
  serverExternalPackages: ["@aws-sdk/client-textract", "@aws-sdk/client-s3"],
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
  },
  turbopack: {
    root: __dirname,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "production.promaticstechnologies.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "secure.gravatar.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "0.gravatar.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
