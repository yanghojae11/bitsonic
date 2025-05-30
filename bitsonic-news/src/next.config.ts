// next.config.ts
/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    appDir: true, // App Router 사용을 위한 설정
  },
  reactStrictMode: true,
  swcMinify: true,
};

export default nextConfig;
