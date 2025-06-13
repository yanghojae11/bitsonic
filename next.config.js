/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    ARTICLES_API_SECRET: process.env.ARTICLES_API_SECRET,
  },
  images: {
    domains: ['qfqwqvcmvbyxgzpokkla.supabase.co'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'qfqwqvcmvbyxgzpokkla.supabase.co',
        pathname: '/storage/v1/object/public/**', 
      },
    ],
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals.push('@supabase/supabase-js', '@supabase/realtime-js');
    }
    return config;
  },
 
  async rewrites() {
    return [
      {
        source: '/supabase-images/:path*', 
        destination: 'https://qfqwqvcmvbyxgzpokkla.supabase.co/storage/v1/object/public/:path*', 
      },
    ];
  },
};

module.exports = nextConfig;
