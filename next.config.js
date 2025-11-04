/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverComponentsExternalPackages: ['@sparticuz/chromium', 'puppeteer-core'],
    outputFileTracingIncludes: {
      '/pages/api/add-product.ts': ['node_modules/@sparticuz/chromium/**']
    }
  }
};

module.exports = nextConfig;
