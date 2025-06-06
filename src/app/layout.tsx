// src/app/layout.tsx

import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { AuthProvider } from '@/contexts/AuthContext';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  // 1. 사이트 제목: 명확하고 키워드를 포함하며, 브랜드 이름과 함께 나타나도록 합니다.
  title: '코인 인사이트: 실시간 암호화폐 뉴스 & 분석',
  // 2. 설명: 사이트의 핵심 내용을 요약하고 관련 키워드를 포함하여 검색 엔진에 노출되도록 합니다.
  description: '최신 암호화폐 뉴스, 시장 분석, 가격 변동 및 투자 전략을 제공하는 전문 플랫폼입니다. 비트코인, 이더리움 등 주요 디지털 자산의 심층 정보를 확인하세요.',
  // 3. 키워드: 검색 엔진이 사이트의 주제를 파악하는 데 도움을 줍니다. (선택 사항이지만 도움이 될 수 있습니다.)
  keywords: ['암호화폐 뉴스', '코인 뉴스', '비트코인', '이더리움', '알트코인', '블록체인', '가상자산', '투자 전략', '시장 분석', 'NFT', '디파이'],
  // 4. 캐노니컬 URL: 중복 콘텐츠 문제를 방지하고 선호하는 URL을 지정합니다. 실제 도메인으로 변경해야 합니다.
  alternates: {
    canonical: 'https://yourcloi.vercel.app', // 실제 사이트의 도메인 URL로 변경해주세요.
  },
  // 5. Open Graph (OG) 메타데이터: 소셜 미디어 공유 시 더 풍부한 미리보기를 제공합니다.
  openGraph: {
    title: '코인 인사이트: 실시간 암호화폐 뉴스 & 분석',
    description: '최신 암호화폐 뉴스, 시장 분석, 가격 변동 및 투자 전략을 제공하는 전문 플랫폼입니다. 비트코인, 이더리움 등 주요 디지털 자산의 심층 정보를 확인하세요.',
    url: 'https://yourcloi.vercel.app', // 실제 사이트의 도메인 URL로 변경해주세요.
    siteName: '코인 인사이트', // 소셜 미디어에 표시될 사이트 이름
    images: [
      {
        url: 'https://yourcloi.vercel.app/og-image.png', // 소셜 미디어 공유 시 사용될 이미지 URL (필요하다면 실제 이미지 경로로 변경)
        width: 1200, // 권장 너비
        height: 630, // 권장 높이
        alt: '코인 인사이트 로고 또는 관련 이미지',
      },
    ],
    locale: 'ko_KR', // 한국어 페이지임을 명시
    type: 'website', // 웹사이트 유형
  },
  // 6. Twitter Card 메타데이터: 트위터 공유 시 사용될 카드 유형 및 정보
  twitter: {
    card: 'summary_large_image', // 큰 이미지와 함께 요약
    title: '코인 인사이트: 실시간 암호화폐 뉴스 & 분석',
    description: '최신 암호화폐 뉴스, 시장 분석, 가격 변동 및 투자 전략을 제공하는 전문 플랫폼입니다. 비트코인, 이더리움 등 주요 디지털 자산의 심층 정보를 확인하세요.',
    images: ['https://yourcloi.vercel.app/twitter-image.png'], // 트위터 공유 시 사용될 이미지 URL (필요하다면 실제 이미지 경로로 변경)
    // creator: '@yourtwitterhandle', // 트위터 계정이 있다면 추가 (선택 사항)
  },
  // 7. 로봇 메타 태그: 검색 엔진 크롤링 지시
  robots: {
    index: true, // 페이지를 색인하도록 허용
    follow: true, // 페이지의 링크를 따라가도록 허용
    nocache: true, // 캐시하지 않도록 지시 (일반적으로는 불필요하지만, 실시간 뉴스에는 고려 가능)
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      'max-video-preview': -1,
      'max-snippet': -1,
    },
  },
  // 8. 언어 설정: HTML lang 속성과 동일하게 설정
  // 이 부분은 next.config.js에서 i18n 설정을 통해 하는 것이 더 일반적이지만, 여기서는 직접 명시합니다.
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko"> {/* HTML 문서의 언어를 한국어로 설정 */}
      <body className={inter.className}>
        <AuthProvider>
          <div className="flex flex-col min-h-screen">
            <Navbar />
            <main className="flex-grow">
              {children}
            </main>
            <Footer />
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}