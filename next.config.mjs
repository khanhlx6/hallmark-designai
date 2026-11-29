import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ['*.e2b.app'],
  skipTrailingSlashRedirect: true,
  webpack(config) {
    config.resolve.alias['@'] = join(__dirname, 'src');
    return config;
  },
  outputFileTracingIncludes: {
    '/api/deal': ['./skills/hallmark/**/*'],
    '/api/audit': ['./skills/hallmark/**/*'],
    '/api/audit/sample': ['./skills/hallmark/scripts/fixtures/**/*'],
    '/api/generate': ['./skills/hallmark/**/*'],
    '/studio': ['./skills/hallmark/references/themes/index.json'],
    '/gallery': ['./skills/hallmark/references/themes/index.json'],
    '/gallery/[slug]': ['./skills/hallmark/references/themes/**/*'],
  },
  async headers() {
    return [
      {
        source: '/fonts/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/',
          destination: '/landing.html',
        },
        {
          source: '/themes/:slug/',
          destination: '/themes/:slug/index.html',
        },
        {
          source: '/made/:slug/',
          destination: '/made/:slug/index.html',
        },
      ],
    };
  },
};

export default nextConfig;
