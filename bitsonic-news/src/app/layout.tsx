// app/layout.tsx
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';

import '@/app/globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

// ── Google Font ─────────────────────────────────────────────
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',            // Tailwind에서 var(--font-inter) 사용 가능
  display: 'swap',
});

// ── 사이트 전체 메타데이터 ─────────────────────────────────
export const metadata: Metadata = {
  title: {
    default: 'Bitsonic | 실시간 암호화폐 뉴스',
    template: '%s | Bitsonic',
  },
  description: '전 세계 최신 가상자산 뉴스를 실시간으로 제공합니다.',
  metadataBase: new URL('https://bitsonic.com'),
  openGraph: {
    title: 'Bitsonic',
    description: '전 세계 최신 가상자산 뉴스를 실시간으로 제공합니다.',
    url: 'https://bitsonic.com',
    siteName: 'Bitsonic',
    locale: 'ko_KR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Bitsonic',
    description: '실시간 암호화폐 뉴스 포털',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  // ```
  // (선택) favicon 지정:
  // icons: { icon: '/favicon.ico' },
  // ```
};

// ── 루트 레이아웃 ───────────────────────────────────────────
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${inter.variable}`}>
      <head>
        {/* 뷰포트 메타 태그 (Next 13+에서도 head에 직접 선언 가능) */}
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>

      <body className="min-h-screen bg-[#f9fafb] text-gray-800 flex flex-col">
        <Navbar />

        <main className="flex-1 w-full max-w-5xl mx-auto px-6 py-10">
          {children}
        </main>

        <Footer />

        {/* (선택) 웹 분석 스크립트 자리 */}
        {/* <script src="https://.../analytics.js" defer /> */}
      </body>
    </html>
  );
}
