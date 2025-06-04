/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  },
  images: {
    domains: ['qfqwqvcmvbyxgzpokkla.supabase.co'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'qfqwqvcmvbyxgzpokkla.supabase.co',
        pathname: '/storage/v1/object/public/news/2025/**', // optional (강력 권장)
      },
    ],
  },
};

module.exports = nextConfig;
