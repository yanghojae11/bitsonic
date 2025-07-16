'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function AdRefresh() {
  const pathname = usePathname();

  useEffect(() => {
    // 타이머를 사용하여 페이지 로드 후 지연 실행
    const timer = setTimeout(() => {
      try {
        // Trigger a re-scan whenever the route changes
        // @ts-ignore — global injected by AdSense script
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (_) {
        // 에러 발생 시 무시
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [pathname]);

  return null;
}