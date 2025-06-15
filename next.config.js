/** @type {import('next').NextConfig} */
const nextConfig = {
  // 성능 최적화
  experimental: {
    optimizeCss: true,
    optimizePackageImports: ['lucide-react', 'swiper'],
    webVitalsAttribution: ['CLS', 'LCP'],
  },
  
  // 압축 및 최적화
  compress: true,
  poweredByHeader: false,
  
  // 환경 변수
  env: {
    SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  },
  
  // 이미지 최적화
  images: {
    domains: ['qfqwqvcmvbyxgzpokkla.supabase.co'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'qfqwqvcmvbyxgzpokkla.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
      {
        protocol: 'https',
        hostname: '*.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: '*.pexels.com',
      },
    ],
    formats: ['image/webp', 'image/avif'],
    minimumCacheTTL: 86400, // 24시간
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  
  // Webpack 최적화
  webpack: (config, { isServer, dev }) => {
    // 클라이언트에서 서버 패키지 제외
    if (!isServer) {
      config.externals.push('@supabase/supabase-js', '@supabase/realtime-js');
    }
    
    // 프로덕션 최적화
    if (!dev) {
      config.optimization = {
        ...config.optimization,
        sideEffects: false,
        usedExports: true,
      };
    }
    
    return config;
  },
  
  // URL 리라이트
  async rewrites() {
    return [
      {
        source: '/supabase-images/:path*',
        destination: 'https://qfqwqvcmvbyxgzpokkla.supabase.co/storage/v1/object/public/:path*',
      },
      // RSS 피드
      {
        source: '/rss.xml',
        destination: '/api/rss',
      },
      // 사이트맵
      {
        source: '/sitemap.xml',
        destination: '/api/sitemap',
      },
    ];
  },
  
  // 헤더 설정
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
      {
        source: '/supabase-images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
  
  // 리다이렉트
  async redirects() {
    return [
      {
        source: '/news/:slug',
        destination: '/article/:slug',
        permanent: true,
      },
      {
        source: '/posts/:slug',
        destination: '/article/:slug',
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;