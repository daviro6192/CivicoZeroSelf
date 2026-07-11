import type { NextConfig } from 'next';

const apiUrl = process.env.API_URL ?? 'http://localhost:3000';

const nextConfig: NextConfig = {
  output: 'standalone',
  transpilePackages: ['@civicozero/shared'],
  devIndicators: false,
  rewrites() {
    return Promise.resolve([
      {
        source: '/api/:path*',
        destination: `${apiUrl}/api/:path*`,
      },
    ]);
  },
  redirects() {
    return Promise.resolve([
      { source: '/activate', destination: '/attivazione', permanent: false },
      { source: '/attivazione-qr', destination: '/attivazione', permanent: false },
      { source: '/studio/manutenzioni', destination: '/studio/interventi', permanent: true },
      { source: '/studio/manutenzioni/:path*', destination: '/studio/interventi/:path*', permanent: true },
      { source: '/connect/manutenzioni', destination: '/connect/interventi', permanent: true },
      { source: '/connect/manutenzioni/:path*', destination: '/connect/interventi/:path*', permanent: true },
    ]);
  },
};

export default nextConfig;
