'use client';

import Image from 'next/image';
import Link from 'next/link';

export default function HeroSection() {
  return (
    <section className="relative w-full h-64 md:h-80 lg:h-96 mb-6">
      <Image
        src="https://images.unsplash.com/photo-1667371173279-f90694866ab1?auto=format&fit=crop&w=1200&q=80"
        alt="코인 인사이트 배경"
        fill
        priority
        sizes="(max-width: 768px) 100vw, 80vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-white">
        <h1 className="text-2xl md:text-3xl font-bold mb-2">암호화폐 뉴스의 모든 것</h1>
        <Link href="/" className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-md text-sm">
          최신 기사 보기
        </Link>
      </div>
    </section>
  );
}
