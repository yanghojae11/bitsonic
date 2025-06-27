// src/components/OptimizedImage.tsx - 이미지 최적화 컴포넌트
'use client';

import Image from 'next/image';
import { useState } from 'react';
import { cn } from '@/lib/utils';

interface OptimizedImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  fill?: boolean;
  className?: string;
  priority?: boolean;
  sizes?: string;
  fallbackSrc?: string;
  /**
   * Disable next/image optimization. This is useful when the image domain is
   * not whitelisted or when optimisation fails on the client side.
   */
  unoptimized?: boolean;
}

export default function OptimizedImage({
  src,
  alt,
  width,
  height,
  fill = false,
  className,
  priority = false,
  sizes = '100vw',
  fallbackSrc = '/placeholder-card.jpg',
  unoptimized,
}: OptimizedImageProps) {
  const [imgSrc, setImgSrc] = useState(src || fallbackSrc);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const handleLoad = () => {
    setIsLoading(false);
    setHasError(false);
  };

  const handleError = () => {
    if (imgSrc !== fallbackSrc) {
      setImgSrc(fallbackSrc);
      setHasError(true);
    }
    setIsLoading(false);
  };

  // 🔧 수정: 이미지 props를 분리하여 조건부 전달
  const imageProps: any = {
    src: imgSrc,
    alt,
    className: cn(
      'transition-opacity duration-300',
      isLoading ? 'opacity-0' : 'opacity-100',
      hasError ? 'filter grayscale' : '',
      className
    ),
    onLoad: handleLoad,
    onError: handleError,
    priority,
    quality: 85,
    loading: priority ? 'eager' : 'lazy',
  };

  // fill과 width/height를 조건적으로 추가
  if (fill) {
    imageProps.fill = true;
  } else {
    imageProps.width = width;
    imageProps.height = height;
  }
  imageProps.sizes = sizes;

  // When the image source points to an external domain that might not be
  // whitelisted, fall back to the browser's default behaviour. Also bypass
  // optimisation for images served via the `/supabase-images` proxy route.
  if (
    unoptimized ||
    imgSrc.startsWith('http') ||
    imgSrc.startsWith('/supabase-images')
  ) {
    imageProps.unoptimized = true;
  }

  return (
    <div className={cn('relative overflow-hidden', className)}>
      {isLoading && (
        <div className="absolute inset-0 bg-gray-200 animate-pulse flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
        </div>
      )}
      
      <Image {...imageProps} />
    </div>
  );
}