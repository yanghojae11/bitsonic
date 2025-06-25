'use client';
import dynamic from 'next/dynamic';

const HorizontalCardSlider = dynamic(() => import('./HorizontalCardSlider'), {
  ssr: false,
});

export default HorizontalCardSlider;
