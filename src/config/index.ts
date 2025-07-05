// src/config/index.ts - 전역 설정 파일

export const SITE_CONFIG = {
  name: '코인 인사이트',
  description: '실시간 암호화폐 뉴스 & 시장 분석 플랫폼',
  url: process.env.NEXT_PUBLIC_SITE_URL || 'https://bitsonic.co.kr',
  logo: '/logo.png',
  favicon: '/favicon.ico',
  ogImage: '/og-image.png',
  twitterImage: '/twitter-image.png',
  twitter: '@coininsight_kr',
  keywords: [
    '암호화폐',
    '코인',
    '뉴스',
    '비트코인',
    '이더리움',
    '블록체인',
    '가상자산',
    'NFT',
    '디파이',
    '크립토'
  ],
} as const;

export const API_CONFIG = {
  supabase: {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL!,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  },
  revalidate: {
    homepage: 1800, // 30분
    article: 3600,  // 1시간
    sitemap: 86400, // 24시간
  },
} as const;

export const UI_CONFIG = {
  pagination: {
    articlesPerPage: 12,
    maxPages: 50,
  },
  limits: {
    mainSlider: 5,
    rankingNews: 7,
    realTimeFeed: 8,
    sectionCards: 6,
    sidebarItems: 6,
  },
  breakpoints: {
    sm: '640px',
    md: '768px',
    lg: '1024px',
    xl: '1280px',
    '2xl': '1536px',
  },
} as const;

export const SOURCE_CONFIG = {
  'naver-money': {
    displayName: '네이버 경제',
    icon: '💰',
    color: 'green',
    category: 'economy',
  },
  'naver-category10': {
    displayName: '네이버 부동산',
    icon: '🏠',
    color: 'blue',
    category: 'realestate',
  },
  'bloomingbit': {
    displayName: '블루밍비트',
    icon: '🪙',
    color: 'yellow',
    category: 'crypto',
  },
  exchange: {
    displayName: '거래소별 사용법',
    icon: '🏦',
    color: 'teal',
    category: 'guide',
  },
  'nate-top10': {
    displayName: '네이트 랭킹',
    icon: '🔥',
    color: 'red',
    category: 'trending',
  },
} as const;

export const SOCIAL_LINKS = {
  twitter: 'https://twitter.com/coininsight_kr',
  telegram: 'https://t.me/coininsight_kr',
  youtube: 'https://youtube.com/@coininsight_kr',
  email: 'contact@coininsight.kr',
} as const;

// 타입 헬퍼
export type SourceType = keyof typeof SOURCE_CONFIG;
export type CategoryType = (typeof SOURCE_CONFIG)[SourceType]['category'];