/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['@prisma/client', 'prisma', 'yahoo-finance2'],
  },
  webpack: (config) => {
    // Prevent bundling yahoo-finance2 Deno test files
    config.resolve.alias = {
      ...config.resolve.alias,
      '@std/testing/mock': false,
    }
    return config
  },
}

module.exports = nextConfig
