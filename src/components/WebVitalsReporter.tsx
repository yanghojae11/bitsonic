'use client';

import { useEffect } from 'react';
import { onCLS, onFID, onFCP, onLCP, onTTFB } from 'web-vitals';

export default function WebVitalsReporter() {
  useEffect(() => {
    if (typeof window !== 'undefined' && process.env.NODE_ENV === 'production') {
      // Core Web Vitals 측정
      onCLS((metric) => {
        console.log('CLS:', metric);
      });
      onFID((metric) => {
        console.log('FID:', metric);
      });
      onFCP((metric) => {
        console.log('FCP:', metric);
      });
      onLCP((metric) => {
        console.log('LCP:', metric);
      });
      onTTFB((metric) => {
        console.log('TTFB:', metric);
      });
    }
  }, []);

  return null;
}