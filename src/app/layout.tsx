// src/app/layout.tsx
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Script from 'next/script';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  preload: true,
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://bitsonic.co.kr';

export const metadata: Metadata = {
  title: {
    default: '비트소닉 - 코인 거래소 문제해결 가이드',
    template: '%s | 비트소닉'
  },
  description: '업비트, 빗썸, 바이낸스 등 암호화폐 거래소 이용 중 출금 안됨, 트래블룰, 수수료 등 문제 해결 방법을 쉽게 찾아보세요.',
  keywords: ['거래소 출금', '트래블룰', '업비트 출금 방법', '빗썸 사용법', '바이낸스 한국어 가이드', '코인 거래소', '암호화폐 문제해결'],
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    siteName: '비트소닉',
    title: '비트소닉 - 코인 거래소 문제해결 가이드',
    description: '업비트, 빗썸, 바이낸스 등 암호화폐 거래소 이용 중 출금 안됨, 트래블룰, 수수료 등 문제 해결 방법을 쉽게 찾아보세요.',
    url: SITE_URL,
    images: [
      {
        url: `${SITE_URL}/og-image.png`,
        width: 1200,
        height: 630,
        alt: '비트소닉 - 코인 거래소 문제해결 가이드',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: '비트소닉 - 코인 거래소 문제해결 가이드',
    description: '업비트, 빗썸, 바이낸스 등 암호화폐 거래소 이용 중 출금 안됨, 트래블룰, 수수료 등 문제 해결 방법을 쉽게 찾아보세요.',
    images: [`${SITE_URL}/og-image.png`],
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
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: '비트소닉',
  url: SITE_URL,
  description: '코인 거래소 문제해결 가이드',
  publisher: {
    '@type': 'Organization',
    name: '비트소닉',
    url: SITE_URL,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="scroll-smooth">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <link rel="dns-prefetch" href="//fonts.googleapis.com" />
        <link rel="dns-prefetch" href="//pagead2.googlesyndication.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.svg" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5" />
        <meta name="theme-color" content="#1D4ED8" />
        <Script
          id="google-adsense"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${process.env.NEXT_PUBLIC_ADSENSE_CLIENT}`}
          strategy="lazyOnload"
          crossOrigin="anonymous"
        />
      </head>
      <body className={`${inter.className} antialiased`}>
        <div className="flex flex-col min-h-screen bg-gray-50">
          <Navbar />
          <main className="flex-1 overflow-x-hidden">
            {children}
          </main>
          <Footer />
        </div>
      </body>
    </html>
  );
}
