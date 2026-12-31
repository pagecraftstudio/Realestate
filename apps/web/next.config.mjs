import createNextIntlPlugin from 'next-intl/plugin'

const withNextIntl = createNextIntlPlugin('./i18n/request.ts')

const securityHeaders = [
  { key: 'X-DNS-Prefetch-Control',   value: 'on' },
  { key: 'X-Content-Type-Options',   value: 'nosniff' },
  { key: 'Referrer-Policy',          value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy',       value: 'camera=(), microphone=(), geolocation=()' },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,

  experimental: {
    // Next 14: keep Fastify/Prisma/api as external Node.js modules (not bundled by webpack)
    serverComponentsExternalPackages: [
      'api',
      'fastify',
      '@fastify/cors',
      '@fastify/cookie',
      '@fastify/helmet',
      '@fastify/jwt',
      '@fastify/multipart',
      '@fastify/swagger',
      '@fastify/swagger-ui',
      'fastify-raw-body',
      '@prisma/client',
      'prisma',
      'bcryptjs',
      'nanoid',
      '@supabase/supabase-js',
      '@supabase/ssr',
      'zod',
      'docxtemplater',
      'pizzip',
    ],
  },

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '54321',
      },
    ],
  },

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ]
  },

  productionBrowserSourceMaps: false,
}

export default withNextIntl(nextConfig)
