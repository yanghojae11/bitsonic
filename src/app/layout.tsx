// src/app/layout.tsx

import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar'; // Navbar 컴포넌트 임포트
import Footer from '@/components/Footer'; // Footer 컴포넌트 임포트
import { AuthProvider } from '@/contexts/AuthContext'; // AuthProvider 임포트

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: '나의 뉴스 사이트',
  description: '최신 뉴스와 분석을 제공합니다.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className={inter.className}>
        {/* AuthProvider로 전체 애플리케이션을 래핑하여 인증 컨텍스트를 제공합니다. */}
        <AuthProvider>
          <div className="flex flex-col min-h-screen">
            <Navbar /> {/* 상단 내비게이션 바 */}
            <main className="flex-grow">
              {children} {/* 페이지 콘텐츠가 렌더링되는 부분 */}
            </main>
            <Footer /> {/* 하단 푸터 */}
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
