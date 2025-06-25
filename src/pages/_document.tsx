import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html lang="ko">
      <Head>
        {/* CSS Preload */}
        <link
          rel="preload"
          href="/globals.css"
          as="style"
          onLoad="this.rel='stylesheet'"
        />
        {/* 예시 스크립트 지연 로딩 */}
        <script src="/analytics.js" defer />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
