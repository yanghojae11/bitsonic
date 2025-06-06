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
  // 기존 설정 아래에 webpack 설정을 추가합니다.
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Supabase Realtime 관련 Critical dependency 경고를 해결하기 위한 webpack 설정
      // 이 설정은 해당 모듈이 서버 빌드에 포함되지 않고 외부 모듈로 처리되도록 합니다.
      config.externals.push('@supabase/supabase-js', '@supabase/realtime-js');
    }
    return config;
  },
};

module.exports = nextConfig;
