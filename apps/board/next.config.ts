import type { NextConfig } from 'next';

const apiTarget =
  process.env.BOARD_API_TARGET ?? process.env.MW_DOCK_URL ?? 'http://127.0.0.1:3000';
const proxyPrefixes = [
  '/admin/:path*',
  '/api/:path*',
  '/auth/:path*',
  '/jsonrpc/:path*',
  '/health',
  '/health/:path*',
  '/livez',
  '/readyz',
  '/metrics',
  '/notifications',
  '/notifications/:path*',
  '/whatsapp/:path*',
  '/workflows',
  '/workflows/:path*',
];

const isDev = process.env.NODE_ENV === 'development';
const scriptSrc = isDev
  ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
  : "script-src 'self' 'unsafe-inline'";

const nextConfig: NextConfig = {
  distDir: process.env.MW_BOARD_DIST_DIR ?? '.next',
  output: 'standalone',
  transpilePackages: ["@moonwitness/ui", "@moonwitness/assets"],
  experimental: {
    externalDir: true,
    agentUpgrade: 'security',
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Content-Security-Policy',
            value:
              "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; " +
              `form-action 'self'; ${scriptSrc}; style-src 'self' 'unsafe-inline'; ` +
              "img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:",
          },
        ],
      },
      {
        source: '/environments/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600, stale-while-revalidate=86400',
          },
        ],
      },
      {
        source: '/animation/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600, stale-while-revalidate=86400',
          },
        ],
      },
      {
        source: '/illustrations/home-hero-:variant.webp',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600, stale-while-revalidate=86400',
          },
        ],
      },
    ];
  },
  async rewrites() {
    return proxyPrefixes.map((source) => ({ source, destination: `${apiTarget}${source}` }));
  },
  async redirects() {
    return [
      { source: '/profile', destination: '/board/profile', permanent: true },
      { source: '/settings', destination: '/board/settings', permanent: true },
      { source: '/stories/workbench', destination: '/board/stories/workbench', permanent: true },
      { source: '/m/:model/:id', destination: '/board/m/:model/:id', permanent: true },
      { source: '/m/:model', destination: '/board/m/:model', permanent: true },
    ];
  },
};

export default nextConfig;
